import type { APIRoute } from 'astro';
import { venderFuera } from '@/servidor/productos';
import { falla, json, leerJson } from '@/servidor/respuestas';

/** Descuenta unidades vendidas fuera de la página. */
export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.admin) return falla('Sin permiso.', 403);
  const d = await leerJson(request);
  if (typeof d?.id !== 'string') return falla('Solicitud no válida.');
  if (typeof d.cantidad !== 'number' || !Number.isInteger(d.cantidad) || d.cantidad < 1) return falla('Escriba cuántas unidades vendió.');
  return (await venderFuera(d.id, d.cantidad, d.paraCaja === true)) ? json({ ok: true }) : falla('No hay suficientes unidades. Recargue la página para ver las existencias actuales.', 409);
};
