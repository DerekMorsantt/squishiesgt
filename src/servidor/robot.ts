import { env } from 'cloudflare:workers';

export const mensajeRobot = 'No pudimos comprobar que eres una persona. Recarga la página e intenta de nuevo.';

// La dirección de prueba solo cuenta al compilar para pruebas.
const destino = (import.meta.env.MODE === 'pruebas' && env.TURNSTILE_URL_PRUEBA) || 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/**
 * Confirma con Cloudflare el pase que envió el navegador: vale una sola vez, para
 * esta tienda y para esta acción. Si Cloudflare no responde se deja pasar, para no
 * perder ventas: el límite de intentos sigue protegiendo.
 */
export async function esPersona(pase: unknown, accion: 'pedido' | 'opinion' | 'cuenta', request: Request): Promise<boolean> {
  if (!env.TURNSTILE_CLAVE) { console.error('Falta TURNSTILE_CLAVE: no se comprueban robots.'); return true; }
  if (typeof pase !== 'string' || !pase || pase.length > 2048) return false;
  try {
    const r = await fetch(destino, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(5000),
      body: JSON.stringify({ secret: env.TURNSTILE_CLAVE, response: pase, remoteip: request.headers.get('CF-Connecting-IP') ?? undefined }),
    });
    if (r.status >= 500) throw new Error(String(r.status));
    const d = (await r.json()) as { success?: boolean; action?: string; hostname?: string; 'error-codes'?: string[] };
    if (d['error-codes']?.some((c) => c.includes('secret'))) console.error('TURNSTILE_CLAVE no es válida.');
    return d.success === true && d.action === accion && d.hostname === new URL(request.url).hostname;
  } catch (e) {
    console.error('No se pudo comprobar el pase', e);
    return true;
  }
}
