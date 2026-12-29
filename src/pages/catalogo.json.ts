import type { APIRoute } from 'astro';
import { productosActivos } from '@fuente';
import { aArticulos } from '@/data/articulos';

export const GET: APIRoute = async () =>
  Response.json(aArticulos(await productosActivos()), { headers: { 'Cache-Control': 'no-store' } });
