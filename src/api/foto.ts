import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const GET: APIRoute = async ({ params }) => {
  const nombre = params.nombre ?? '';
  const foto = /^[0-9a-f-]{36}(-m)?$/.test(nombre) ? await env.FOTOS.get(`${nombre}.jpg`) : null;
  if (!foto) return new Response('No encontrada', { status: 404 });
  return new Response(foto.body as unknown as ReadableStream, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' } });
};
