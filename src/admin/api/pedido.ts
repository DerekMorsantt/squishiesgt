import type { APIRoute } from 'astro';
import { cambiarEstado, guardarEnvio } from '@/servidor/pedidos';
import { falla, json, leerJson } from '@/servidor/respuestas';

export const POST: APIRoute = async ({ params, request, locals }) => {
  if (!locals.admin) return falla('Sin permiso.', 403);
  const d = await leerJson(request);
  if (!d) return falla('Solicitud no válida.');
  const ref = params.ref ?? '';
  const r = 'estado' in d ? await cambiarEstado(ref, d.estado, locals.admin) : await guardarEnvio(ref, d.envio, d.guia, locals.admin);
  return r.ok ? json({ estado: r.pedido.estado }) : falla(r.mensaje, r.estado);
};
