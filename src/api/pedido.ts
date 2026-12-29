import type { APIRoute } from 'astro';
import { pedidoConClave } from '@/servidor/pedidos';
import { falla, json } from '@/servidor/respuestas';

export const GET: APIRoute = async ({ params, request }) => {
  const p = await pedidoConClave(params.ref ?? '', request.headers.get('X-Clave'));
  return p ? json({ pedido: p }) : falla('No encontramos ese pedido.', 404);
};
