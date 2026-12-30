import { env } from 'cloudflare:workers';

// La dirección de prueba solo cuenta al compilar para pruebas.
const destino = (import.meta.env.MODE === 'pruebas' && env.AVISO_URL_PRUEBA) || 'https://api.resend.com/emails';

/** Remitente con el dominio propio. Sin él, Resend solo entrega correos al dueño de la cuenta. */
const propio = () => (env.AVISO_REMITENTE?.includes('@') ? env.AVISO_REMITENTE : null);
export const correoActivo = (): boolean => !!env.RESEND_CLAVE && !!propio();

export interface Correo { to: string[]; subject: string; text: string; html?: string; headers?: Record<string, string> }

/** Envía uno o varios correos (hasta 100). Lanza un error si el servicio no los acepta. */
export async function enviarCorreo(correo: Correo | Correo[], unico: string): Promise<void> {
  const from = propio() ?? 'Squishgt <onboarding@resend.dev>';
  const varios = Array.isArray(correo);
  const r = await fetch(varios ? `${destino}/batch` : destino, {
    method: 'POST', signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Bearer ${env.RESEND_CLAVE}`, 'Content-Type': 'application/json', 'Idempotency-Key': unico },
    body: JSON.stringify(varios ? correo.map((c) => ({ from, ...c })) : { from, ...correo }),
  });
  if (!r.ok) throw new Error(`Correo rechazado: ${r.status}`);
}

/** Resend gratis admite 100 correos al día: se apartan 15 para los avisos de pedidos. */
const topeDelDia = 85;
const dia = () => new Date().toISOString().slice(0, 10);
export const correosDisponibles = async (): Promise<number> =>
  Math.max(0, topeDelDia - ((await env.DB.prepare('SELECT cantidad FROM correos_dia WHERE dia = ?').bind(dia()).first<number>('cantidad')) ?? 0));
/** Aparta lugar para enviar `n` correos hoy. */
export const apartarCorreos = async (n: number): Promise<boolean> =>
  !!(await env.DB.prepare('INSERT INTO correos_dia (dia, cantidad) VALUES (?1, ?2) ON CONFLICT (dia) DO UPDATE SET cantidad = cantidad + ?2 WHERE cantidad + ?2 <= ?3 RETURNING cantidad').bind(dia(), n, topeDelDia).first());
