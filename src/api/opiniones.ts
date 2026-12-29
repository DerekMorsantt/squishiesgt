import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { esPersona, mensajeRobot } from '@/servidor/robot';
import { falla, json, leerFormulario, visitante } from '@/servidor/respuestas';
import { tipoComprobante } from '@/shared/comprobante';
import { validarOpinion } from '@/shared/opinion';

/** Tope de opiniones sin revisar: evita que llenen el almacenamiento. */
const maximoPendientes = 100;

/** Recibe la opinión de un cliente. Queda pendiente hasta que se apruebe en el panel. */
export const POST: APIRoute = async ({ request }) => {
  const { success } = await env.LIMITE.limit({ key: `opinion:${visitante(request)}` });
  if (!success) return falla('Hiciste demasiados intentos. Espera un minuto y prueba de nuevo.', 429);
  const form = await leerFormulario(request, 3_100_000);
  if (form === false) return falla('La foto es demasiado grande.', 413);
  if (!form) return falla('Solicitud no válida.');
  if (form.get('sitio')) return json({ recibida: true }, 201); // campo invisible: solo lo llena un robot
  const r = validarOpinion(Object.fromEntries(['producto', 'nombre', 'estrellas', 'texto'].map((k) => [k, form.get(k)])));
  if ('mensaje' in r) return falla(r.mensaje);
  if (!(await esPersona(form.get('robot'), 'opinion', request))) return falla(mensajeRobot, 403);
  const o = r.opinion;
  if (!(await env.DB.prepare('SELECT 1 FROM productos WHERE slug = ? AND activo = 1').bind(o.producto).first())) return falla('Ese producto ya no está disponible.', 404);

  const pendientes = await env.DB.prepare('SELECT COUNT(*) AS n FROM opiniones WHERE publicada = 0').first<number>('n');
  if ((pendientes ?? 0) >= maximoPendientes) return falla('Por ahora no podemos recibir más comentarios. Intenta de nuevo otro día.', 503);

  const archivo = form.get('foto');
  let foto = '';
  if (archivo instanceof File && archivo.size) {
    const bytes = await archivo.arrayBuffer();
    if (bytes.byteLength > 3_000_000 || tipoComprobante(new Uint8Array(bytes)) !== 'jpg') return falla('La foto no es válida.');
    const id = crypto.randomUUID();
    await env.FOTOS.put(`${id}.jpg`, bytes);
    foto = `fotos/${id}.jpg`;
  }
  await env.DB.prepare('INSERT INTO opiniones (id, producto, nombre, estrellas, texto, foto) VALUES (?,?,?,?,?,?)').bind(crypto.randomUUID(), o.producto, o.nombre, o.estrellas, o.texto, foto).run();
  return json({ recibida: true }, 201);
};
