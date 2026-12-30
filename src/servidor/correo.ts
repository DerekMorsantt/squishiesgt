import { env } from 'cloudflare:workers';

// La dirección de prueba solo cuenta al compilar para pruebas.
const destino = (import.meta.env.MODE === 'pruebas' && env.AVISO_URL_PRUEBA) || 'https://api.resend.com/emails';

/** Remitente con el dominio propio. Sin él, Resend solo entrega correos al dueño de la cuenta. */
const propio = () => (env.AVISO_REMITENTE?.includes('@') ? env.AVISO_REMITENTE : null);
export const correoActivo = (): boolean => !!env.RESEND_CLAVE && !!propio();

export interface Correo { to: string[]; subject: string; text: string; html?: string; headers?: Record<string, string> }

/** Remitente de prueba de Resend: solo llega al dueño de la cuenta. */
const dePrueba = 'Squishgt <onboarding@resend.dev>';

export class CorreoRechazado extends Error {}

/** Envía uno o varios correos (hasta 100). Lanza un error si el servicio no los acepta. */
export async function enviarCorreo(correo: Correo | Correo[], unico: string, from = propio() ?? dePrueba): Promise<void> {
  const varios = Array.isArray(correo);
  const r = await fetch(varios ? `${destino}/batch` : destino, {
    method: 'POST', signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Bearer ${env.RESEND_CLAVE}`, 'Content-Type': 'application/json', 'Idempotency-Key': unico },
    body: JSON.stringify(varios ? correo.map((c) => ({ from, ...c })) : { from, ...correo }),
  });
  if (r.ok) return anotar('');
  const { message } = (await r.json().catch(() => ({}))) as { message?: unknown };
  const motivo = `${r.status} ${typeof message === 'string' ? message : ''}`.trim().slice(0, 300);
  await anotar(motivo);
  throw new CorreoRechazado(`Correo rechazado: ${motivo}`);
}

/** Aviso para la administración: si el dominio propio falla, sale con el remitente de prueba. */
export async function enviarAlDueno(correo: Correo, unico: string): Promise<void> {
  try { await enviarCorreo(correo, unico); } catch (e) {
    if (!(e instanceof CorreoRechazado) || !propio()) throw e;
    const motivo = await ultimaFalla();
    await enviarCorreo(correo, `${unico}/prueba`, dePrueba);
    await anotar(motivo); // el dominio sigue fallando para los clientes
  }
}

/** Resend gratis admite 100 correos al día: se apartan 15 para los avisos de pedidos. */
const topeDelDia = 85;
const dia = () => new Date().toISOString().slice(0, 10);
export const correosDisponibles = async (): Promise<number> =>
  Math.max(0, topeDelDia - ((await env.DB.prepare('SELECT cantidad FROM correos_dia WHERE dia = ?').bind(dia()).first<number>('cantidad')) ?? 0));
/** Guarda por qué se rechazó el último correo, para mostrarlo en el panel. */
const anotar = async (falla: string): Promise<void> => {
  await env.DB.prepare("INSERT INTO correos_dia (dia, cantidad, falla) VALUES (?1, 0, ?2) ON CONFLICT (dia) DO UPDATE SET falla = ?2 WHERE falla <> ?2").bind(dia(), falla).run().catch(() => { /* no impide el envío */ });
};
export const ultimaFalla = async (): Promise<string> =>
  (await env.DB.prepare('SELECT falla FROM correos_dia ORDER BY dia DESC LIMIT 1').first<string>('falla')) ?? '';
/** Devuelve el lugar de `n` correos que no salieron. */
export const devolverCorreos = (n: number) => env.DB.prepare('UPDATE correos_dia SET cantidad = MAX(0, cantidad - ?) WHERE dia = ?').bind(n, dia()).run();
/** Aparta lugar para enviar `n` correos hoy. */
export const apartarCorreos = async (n: number): Promise<boolean> =>
  !!(await env.DB.prepare('INSERT INTO correos_dia (dia, cantidad) VALUES (?1, ?2) ON CONFLICT (dia) DO UPDATE SET cantidad = cantidad + ?2 WHERE cantidad + ?2 <= ?3 RETURNING cantidad').bind(dia(), n, topeDelDia).first());
