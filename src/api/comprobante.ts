import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { guardarComprobante, pedidoConClave } from '@/servidor/pedidos';
import { falla, json, leerBytes } from '@/servidor/respuestas';
import { esperaTransferencia } from '@/shared/estados';
import { maximoComprobante, tipoComprobante } from '@/shared/comprobante';

export const POST: APIRoute = async ({ params, request }) => {
  const p = await pedidoConClave(params.ref ?? '', request.headers.get('X-Clave'));
  if (!p) return falla('No encontramos ese pedido.', 404);
  const { success } = await env.LIMITE.limit({ key: `comprobante:${p.referencia}` });
  if (!success) return falla('Espere un minuto antes de enviar otro archivo.', 429);
  if (!esperaTransferencia(p)) return falla('Este pedido ya no necesita comprobante.', 409);
  const bytes = await leerBytes(request, maximoComprobante);
  if (!bytes) return falla('El archivo pesa más de 5 MB.', 413);
  const tipo = tipoComprobante(bytes);
  if (!tipo) return falla('Ese archivo no es una imagen ni un PDF válido.');
  let nombre = 'comprobante';
  try { nombre = decodeURIComponent(request.headers.get('X-Nombre') ?? '').replace(/[\p{C}]/gu, '').slice(0, 100) || nombre; } catch { /* nombre ilegible */ }
  // El estado no cambia: solo el administrador confirma el pago.
  await guardarComprobante(p, bytes.buffer, tipo, nombre);
  return json({ comprobante: nombre });
};
