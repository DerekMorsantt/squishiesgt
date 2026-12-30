import { defineMiddleware } from 'astro:middleware';
import { env, waitUntil } from 'cloudflare:workers';
import { verificarAdmin } from './acceso';
import { direccionPrincipal } from './direccion';
import { borrarVencidos } from './pedidos';
import { falla, visitante } from './respuestas';

const negar = (texto: string) => new Response(texto, { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

// La llave de prueba solo cuenta al compilar para pruebas; en producción se ignora.
const ajustes = { ...env, CERTIFICADOS_PRUEBA: import.meta.env.MODE === 'pruebas' ? env.CERTIFICADOS_PRUEBA : undefined };

/** Estadísticas de visitas de Cloudflare. No se cargan donde hay datos de clientes. */
const estadisticas = 'https://static.cloudflareinsights.com';
const sinEstadisticas = /^\/(admin|api|cuenta|premios|baja|pedido|mis-pedidos|checkout)(\/|$)/i;

/** Consultas que leen la base de datos en cada llamada. */
const esLectura = (metodo: string, ruta: string) => /^\/api\/(mis-pedidos|baja)\/?$/.test(ruta) || (metodo === 'GET' && /^\/api\/(cuenta\/?$|pedidos\/)/.test(ruta));

/** Las visitas hacen de reloj: una vez por hora se borran los pedidos sin atender. */
let ultimaLimpieza = 0;

export const onRequest = defineMiddleware(async (contexto, seguir) => {
  const { request, url, routePattern, locals } = contexto;
  const otra = direccionPrincipal(url);
  if (otra && ['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 301, headers: { Location: otra } });
  const privada = /^\/admin(\/|$)/i.test(routePattern) || /^\/admin(\/|$)/i.test(url.pathname);

  // Otra página no puede enviar cambios en nombre de quien visita. La baja la pide el servicio de correo, con la clave de su enlace.
  if (routePattern !== '/api/baja' && !['GET', 'HEAD'].includes(request.method) && request.headers.get('Origin') !== url.origin) return negar('Origen no permitido.');

  if (esLectura(request.method, url.pathname) && !(await env.LECTURAS.limit({ key: `lectura:${visitante(request)}` })).success) {
    const r = falla('Hiciste demasiadas consultas. Espera un minuto y prueba de nuevo.', 429);
    r.headers.set('Cache-Control', 'no-store');
    r.headers.set('Retry-After', '60');
    return r;
  }

  if (privada) {
    const correo = await verificarAdmin(request.headers.get('Cf-Access-Jwt-Assertion'), ajustes);
    if (!correo) return negar('No tiene permiso para entrar aquí.');
    locals.admin = correo;
  }

  if (Date.now() - ultimaLimpieza > 3600000) {
    ultimaLimpieza = Date.now();
    waitUntil(borrarVencidos().catch((e) => console.error('No se pudieron borrar los pedidos sin atender', e)));
  }

  let original: Response;
  try { original = await seguir(); } catch (e) {
    // El detalle queda en el registro privado; al visitante no se le muestra.
    console.error('Error en', routePattern, e);
    original = url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin/api/')
      ? falla('Tuvimos un problema. Intenta de nuevo en un momento.', 500)
      : new Response('Tuvimos un problema. Intenta de nuevo en un momento.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  const r = new Response(original.body, original);
  const csp = r.headers.get('Content-Security-Policy');
  if (csp && !sinEstadisticas.test(url.pathname)) r.headers.set('Content-Security-Policy', csp.replace("script-src 'self'", `script-src 'self' ${estadisticas}`));
  r.headers.set('X-Content-Type-Options', 'nosniff');
  r.headers.set('X-Frame-Options', 'DENY');
  r.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  r.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  r.headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  r.headers.set('Cross-Origin-Resource-Policy', url.pathname.startsWith('/admin') || url.pathname.startsWith('/api/') ? 'same-origin' : 'cross-origin');
  r.headers.set('Strict-Transport-Security', 'max-age=31536000');
  if (privada || url.pathname.startsWith('/api/')) r.headers.set('Cache-Control', 'no-store');
  else if (r.headers.get('Content-Type')?.startsWith('text/html')) {
    // La página puede llevar la foto de quien visita: ningún intermediario la guarda.
    r.headers.set('Cache-Control', 'private, no-cache');
    // Adelanta la página siguiente en cuanto se va a tocar un enlace.
    r.headers.set('Speculation-Rules', '"/adelantar.json"');
  }
  return r;
});
