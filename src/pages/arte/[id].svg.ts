import type { APIRoute } from 'astro';
import { productos } from '@/data/catalogo';
import { dibujar } from '@/data/arte';
import type { Arte } from '@/shared/tipos';

export const getStaticPaths = () =>
  productos.flatMap((p) => p.variantes.map((v) => ({ params: { id: v.id }, props: { arte: v.arte } })));

export const GET: APIRoute<{ arte: Arte }> = ({ props }) =>
  new Response(dibujar(props.arte), { headers: { 'Content-Type': 'image/svg+xml' } });
