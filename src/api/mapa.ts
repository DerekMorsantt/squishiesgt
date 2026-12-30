import type { APIRoute } from 'astro';
import { principales } from '@/data/catalogo';
import { productosActivos } from '@/servidor/fuente';

/** Lista de páginas para Google. */
export const GET: APIRoute = async ({ url }) => {
  const rutas = ['/', '/catalogo/', '/envios-y-pagos/', '/test/', '/guia/', '/preguntas/', ...principales.map((c) => `/categoria/${c.slug}/`), ...(await productosActivos()).map((p) => `/producto/${p.slug}/`)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rutas.map((r) => `<url><loc>${url.origin}${r}</loc></url>`).join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
};
