import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { crearPedido } from '@/servidor/pedidos';
import { falla, json, leerJson } from '@/servidor/respuestas';

export const POST: APIRoute = async ({ request }) => {
  const { success } = await env.LIMITE.limit({ key: `pedido:${request.headers.get('CF-Connecting-IP') ?? ''}` });
  if (!success) return falla('Hizo demasiados intentos. Espere un minuto y pruebe de nuevo.', 429);
  const cuerpo = await leerJson(request);
  if (!cuerpo) return falla('Solicitud no válida.');
  const r = await crearPedido(cuerpo);
  return r.ok ? json({ pedido: r.pedido }, 201) : falla(r.mensaje, r.estado);
};
