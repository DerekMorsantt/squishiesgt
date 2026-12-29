import type { APIRoute } from 'astro';
import { abrirComprobante } from '@/servidor/pedidos';
import { falla } from '@/servidor/respuestas';

const mime: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf' };

export const GET: APIRoute = async ({ params, locals }) => {
  if (!locals.admin) return falla('Sin permiso.', 403);
  const c = await abrirComprobante(params.ref ?? '');
  if (!c?.objeto) return falla('No hay comprobante.', 404);
  const tipo = c.archivo.split('.').pop() ?? '';
  return new Response(c.objeto.body as unknown as ReadableStream, {
    headers: { 'Content-Type': mime[tipo] ?? 'application/octet-stream', 'Content-Disposition': tipo === 'pdf' ? 'attachment; filename="comprobante.pdf"' : 'inline' },
  });
};
