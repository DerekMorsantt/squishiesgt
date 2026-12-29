import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { falla, json } from '@/servidor/respuestas';
import { tipoComprobante } from '@/shared/comprobante';
import { validarOpinion } from '@/shared/opinion';

/** Recibe la opinión de un cliente. Queda pendiente hasta que se apruebe en el panel. */
export const POST: APIRoute = async ({ request }) => {
  const { success } = await env.LIMITE.limit({ key: `opinion:${request.headers.get('CF-Connecting-IP') ?? ''}` });
  if (!success) return falla('Hizo demasiados intentos. Espere un minuto y pruebe de nuevo.', 429);
  if (Number(request.headers.get('Content-Length')) > 3_100_000) return falla('La foto es demasiado grande.', 413);
  const form = await request.formData().catch(() => null);
  if (!form) return falla('Solicitud no válida.');
  if (form.get('sitio')) return json({ recibida: true }, 201); // campo invisible: solo lo llena un robot
  const r = validarOpinion(Object.fromEntries(['producto', 'nombre', 'estrellas', 'texto'].map((k) => [k, form.get(k)])));
  if ('mensaje' in r) return falla(r.mensaje);
  const o = r.opinion;
  if (!(await env.DB.prepare('SELECT 1 FROM productos WHERE slug = ? AND activo = 1').bind(o.producto).first())) return falla('Ese producto ya no está disponible.', 404);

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
