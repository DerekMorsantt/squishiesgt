import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { agregarDispositivo, direccionValida, llavePublica, quitarDispositivo, ultimoAviso } from '@/servidor/novedades';
import { falla, json, leerJson, visitante } from '@/servidor/respuestas';

/** Lo consulta el teléfono al recibir una notificación, para saber qué mostrar. */
export const GET: APIRoute = async () => {
  const a = await ultimoAviso();
  return json(a ? { id: a.id, titulo: a.titulo, texto: a.texto } : {});
};

/** Activa o quita las notificaciones de un dispositivo, o deja de enviar correos con la clave del enlace. */
export const POST: APIRoute = async ({ request }) => {
  const { success } = await env.LIMITE.limit({ key: `avisos:${visitante(request)}` });
  if (!success) return falla('Hiciste demasiados intentos. Espera un minuto y prueba de nuevo.', 429);
  const d = await leerJson(request, 5000);
  if (!d) return falla('Solicitud no válida.');
  if (typeof d.baja === 'string') {
    if (/^[0-9a-f]{48}$/.test(d.baja)) await env.DB.prepare('UPDATE cuentas SET avisos = 0 WHERE baja = ?').bind(d.baja).run();
    return json({ listo: true });
  }
  const direccion = direccionValida(d.direccion);
  if (!direccion || !llavePublica()) return falla('Este navegador no permite recibir notificaciones.');
  if (d.quitar === true) { await quitarDispositivo(direccion); return json({ listo: true }); }
  return (await agregarDispositivo(direccion)) ? json({ listo: true }, 201) : falla('Por ahora no podemos agregar más dispositivos.', 503);
};
