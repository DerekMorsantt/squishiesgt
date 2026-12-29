import type { APIRoute } from 'astro';
import { articulos } from '@/data/articulos';

export const GET: APIRoute = () => Response.json(articulos);
