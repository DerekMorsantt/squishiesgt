import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { olvidarProductos } from '@/servidor/fuente';
import { guardarProducto } from '@/servidor/productos';
import { falla, json, leerJson } from '@/servidor/respuestas';
import { validarProducto } from '@/shared/producto';

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.admin) return falla('Sin permiso.', 403);
  const cuerpo = await leerJson(request);
  if (!cuerpo) return falla('Solicitud no válida.');
  const r = validarProducto(cuerpo);
  if ('mensaje' in r) return falla(r.mensaje);
  const slug = await guardarProducto(String(cuerpo.slug ?? ''), r.producto);
  return slug ? json({ slug }) : falla('Ese producto ya no existe.', 404);
};

/** Mostrar u ocultar desde la lista. */
export const PATCH: APIRoute = async ({ request, locals }) => {
  if (!locals.admin) return falla('Sin permiso.', 403);
  const d = await leerJson(request);
  if (typeof d?.slug !== 'string' || typeof d.activo !== 'boolean') return falla('Solicitud no válida.');
  await env.DB.prepare('UPDATE productos SET activo = ? WHERE slug = ?').bind(+d.activo, d.slug).run();
  olvidarProductos();
  return json({ activo: d.activo });
};
