import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { falla, json, leerJson } from '@/servidor/respuestas';

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.admin) return falla('Sin permiso.', 403);
  const d = await leerJson(request);
  const id = d?.id;
  if (typeof id !== 'string') return falla('Solicitud no válida.');
  if (d?.accion === 'publicar' || d?.accion === 'ocultar') {
    await env.DB.prepare('UPDATE opiniones SET publicada = ? WHERE id = ?').bind(+(d.accion === 'publicar'), id).run();
  } else if (d?.accion === 'eliminar') {
    const o = await env.DB.prepare('DELETE FROM opiniones WHERE id = ? RETURNING foto').bind(id).first<{ foto: string }>();
    if (o?.foto) await env.FOTOS.delete(o.foto.replace('fotos/', ''));
  } else return falla('Solicitud no válida.');
  return json({ listo: true });
};
