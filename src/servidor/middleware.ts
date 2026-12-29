import { defineMiddleware } from 'astro:middleware';
import { env } from 'cloudflare:workers';
import { verificarAdmin } from './acceso';

const negar = (texto: string) => new Response(texto, { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

// La llave de prueba solo cuenta al compilar para pruebas; en producción se ignora.
const ajustes = { ...env, CERTIFICADOS_PRUEBA: import.meta.env.MODE === 'pruebas' ? env.CERTIFICADOS_PRUEBA : undefined };

export const onRequest = defineMiddleware(async (contexto, seguir) => {
  const { request, url, routePattern, locals } = contexto;
  const privada = /^\/admin(\/|$)/i.test(routePattern) || /^\/admin(\/|$)/i.test(url.pathname);

  // Otra página no puede enviar cambios en nombre de quien visita.
  if (!['GET', 'HEAD'].includes(request.method) && request.headers.get('Origin') !== url.origin) return negar('Origen no permitido.');

  if (privada) {
    const correo = await verificarAdmin(request.headers.get('Cf-Access-Jwt-Assertion'), ajustes);
    if (!correo) return negar('No tiene permiso para entrar aquí.');
    locals.admin = correo;
  }

  const original = await seguir();
  const r = new Response(original.body, original);
  r.headers.set('X-Content-Type-Options', 'nosniff');
  r.headers.set('X-Frame-Options', 'DENY');
  r.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  r.headers.set('Strict-Transport-Security', 'max-age=31536000');
  if (privada || url.pathname.startsWith('/api/')) r.headers.set('Cache-Control', 'no-store');
  return r;
});
