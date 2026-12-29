import type { APIRoute } from 'astro';
import { listaPedidos } from '@/servidor/pedidos';
import { falla } from '@/servidor/respuestas';
import { aCsv } from '@/shared/exportar';

export const GET: APIRoute = async ({ locals }) => {
  if (!locals.admin) return falla('Sin permiso.', 403);
  return new Response(aCsv(await listaPedidos(10_000)), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="pedidos-squishgt.csv"' } });
};
