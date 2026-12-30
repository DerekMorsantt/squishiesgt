import type { APIRoute } from 'astro';
import { productosActivos } from '@fuente';
import { aArticulos } from '@/data/articulos';

export const GET: APIRoute = async ({ url }) =>
  Response.json(aArticulos(await productosActivos(url.searchParams.has('nuevo') ? 1000 : undefined)), { headers: { 'Cache-Control': 'no-store' } });
