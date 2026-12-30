import type { APIRoute } from 'astro';
import { darDeBaja } from '@/servidor/novedades';
import { json } from '@/servidor/respuestas';

/** Botón «Cancelar suscripción» de Gmail y otros correos (RFC 8058): lo pulsa el servicio, no la página. */
export const POST: APIRoute = async ({ url }) => {
  await darDeBaja(url.searchParams.get('clave') ?? '');
  return json({ listo: true });
};

/** Abrir el enlace no cancela nada: los antivirus de correo visitan todos los enlaces. */
export const GET: APIRoute = ({ url, redirect }) => redirect(`/baja/?clave=${encodeURIComponent(url.searchParams.get('clave') ?? '')}`);
