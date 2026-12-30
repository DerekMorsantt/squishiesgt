import type { APIRoute } from 'astro';
import { env, waitUntil } from 'cloudflare:workers';
import { avisarPedido } from '@/servidor/aviso';
import { cuentaDe, excedeVisita } from '@/servidor/cuentas';
import { crearPedido } from '@/servidor/pedidos';
import { esPersona, mensajeRobot } from '@/servidor/robot';
import { falla, json, leerJson, visitante } from '@/servidor/respuestas';

export const POST: APIRoute = async ({ request, url, cookies }) => {
  const { success } = await env.LIMITE.limit({ key: `pedido:${visitante(request)}` });
  if (!success) return falla('Hiciste demasiados intentos. Espera un minuto y prueba de nuevo.', 429);
  const cuerpo = await leerJson(request);
  if (!cuerpo) return falla('Solicitud no válida.');
  if (!(await esPersona(cuerpo.robot, 'pedido', request))) return falla(mensajeRobot, 403);
  if (await excedeVisita(visitante(request), 'pedido')) return falla('Hoy se hicieron demasiados pedidos desde esta conexión. Escríbenos por WhatsApp y te ayudamos.', 429);
  const r = await crearPedido(cuerpo, await cuentaDe(cookies));
  if (r.ok && r.nuevo) waitUntil(avisarPedido(r.pedido, url.origin));
  return r.ok ? json({ pedido: r.pedido }, 201) : falla(r.mensaje, r.estado);
};
