import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { falla, json, leerFormulario } from '@/servidor/respuestas';
import { tipoComprobante } from '@/shared/comprobante';

/** Recibe la foto en dos tamaños, ya reducida por el panel. */
export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.admin) return falla('Sin permiso.', 403);
  const form = await leerFormulario(request, 6_100_000);
  if (form === false) return falla('La foto es demasiado grande.', 413);
  const partes = [form?.get('grande'), form?.get('mini')];
  const bytes: ArrayBuffer[] = [];
  for (const p of partes) {
    if (!(p instanceof File) || p.size > 3_000_000) return falla('La foto es demasiado grande.');
    const b = await p.arrayBuffer();
    if (tipoComprobante(new Uint8Array(b)) !== 'jpg') return falla('El archivo no es una foto válida.');
    bytes.push(b);
  }
  const id = crypto.randomUUID();
  await Promise.all([env.FOTOS.put(`${id}.jpg`, bytes[0]!), env.FOTOS.put(`${id}-m.jpg`, bytes[1]!)]);
  return json({ foto: `fotos/${id}.jpg` }, 201);
};
