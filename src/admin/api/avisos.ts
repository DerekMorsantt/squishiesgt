import type { APIRoute } from 'astro';
import { continuarAviso, crearAviso } from '@/servidor/novedades';
import { falla, json, leerJson } from '@/servidor/respuestas';

export const POST: APIRoute = async ({ request, locals, url }) => {
  if (!locals.admin) return falla('Sin permiso.', 403);
  const d = await leerJson(request);
  if (!d) return falla('Solicitud no válida.');
  if (Number.isInteger(d.id)) {
    const r = await continuarAviso(d.id as number, url.origin);
    return r ? json(r) : falla('No existe ese aviso.', 404);
  }
  const id = await crearAviso(d);
  return typeof id === 'number' ? json({ id }, 201) : falla(id);
};
