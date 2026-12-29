import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { falla, json, leerFormulario } from '@/servidor/respuestas';
import { esVideo, maximoVideo } from '@/shared/video';

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.admin) return falla('Sin permiso.', 403);
  const form = await leerFormulario(request, maximoVideo + 10_000);
  if (form === false) return falla('El video pesa más de 25 MB. Use uno más corto.', 413);
  const archivo = form?.get('video');
  if (!(archivo instanceof File) || archivo.size > maximoVideo) return falla('El video pesa más de 25 MB. Use uno más corto.', 413);
  const bytes = await archivo.arrayBuffer();
  if (!esVideo(new Uint8Array(bytes, 0, Math.min(16, bytes.byteLength)))) return falla('El archivo no es un video MP4 o MOV válido.');
  const id = crypto.randomUUID();
  await env.FOTOS.put(`${id}.mp4`, bytes);
  return json({ video: `videos/${id}.mp4` }, 201);
};
