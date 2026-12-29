import type { APIRoute } from 'astro';
import { env, waitUntil } from 'cloudflare:workers';
import { avisarPedido } from '@/servidor/aviso';
import { crearPedido } from '@/servidor/pedidos';
import { falla, json, leerJson } from '@/servidor/respuestas';

export const POST: APIRoute = async ({ request, url }) => {
  const { success } = await env.LIMITE.limit({ key: `pedido:${request.headers.get('CF-Connecting-IP') ?? ''}` });
  if (!success) return falla('Hiciste demasiados intentos. Espera un minuto y prueba de nuevo.', 429);
  const cuerpo = await leerJson(request);
  if (!cuerpo) return falla('Solicitud no válida.');
  const r = await crearPedido(cuerpo);
  if (r.ok && r.nuevo) waitUntil(avisarPedido(r.pedido, url.origin));
  return r.ok ? json({ pedido: r.pedido }, 201) : falla(r.mensaje, r.estado);
};
