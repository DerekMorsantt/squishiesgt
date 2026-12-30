import type { APIRoute } from 'astro';
import { cuentaDe } from '@/servidor/cuentas';
import { pedidosDe } from '@/servidor/pedidos';
import { falla, json, leerJson } from '@/servidor/respuestas';

/** Los pedidos de la cuenta abierta y los que este dispositivo puede abrir con su clave, en una sola consulta. */
export const POST: APIRoute = async ({ request, cookies }) => {
  const d = await leerJson(request, 10_000);
  if (!d) return falla('Solicitud no válida.');
  return json({ pedidos: await pedidosDe(await cuentaDe(cookies), d.llaves) });
};
