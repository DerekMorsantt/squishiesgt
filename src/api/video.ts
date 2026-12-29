import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

/** Entrega el video por partes, como lo piden los teléfonos. */
export const GET: APIRoute = async ({ params, request }) => {
  const nombre = params.nombre ?? '';
  const info = /^[0-9a-f-]{36}$/.test(nombre) ? await env.FOTOS.head(`${nombre}.mp4`) : null;
  if (!info) return new Response('No encontrado', { status: 404 });
  const headers: Record<string, string> = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=31536000, immutable' };
  const pedido = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') ?? '');
  let inicio = 0;
  let fin = info.size - 1;
  if (pedido && (pedido[1] || pedido[2])) {
    if (pedido[1]) { inicio = Number(pedido[1]); if (pedido[2]) fin = Math.min(fin, Number(pedido[2])); }
    else inicio = Math.max(0, info.size - Number(pedido[2]));
    if (inicio > fin) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${info.size}` } });
    headers['Content-Range'] = `bytes ${inicio}-${fin}/${info.size}`;
  }
  const length = fin - inicio + 1;
  const video = await env.FOTOS.get(`${nombre}.mp4`, { range: { offset: inicio, length } });
  if (!video) return new Response('No encontrado', { status: 404 });
  return new Response(video.body as unknown as ReadableStream, { status: headers['Content-Range'] ? 206 : 200, headers: { ...headers, 'Content-Length': String(length) } });
};
