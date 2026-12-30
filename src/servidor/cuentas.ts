import type { AstroCookies } from 'astro';
import { env } from 'cloudflare:workers';
import { correoValido, fotoInicial, fotos, type DatosCuenta, type Foto } from '@/shared/cuenta';
import { apartarCorreos, devolverCorreos, enviarCorreo } from './correo';

const GALLETA = '__Host-squishgt';
const DURACION = 180 * 86_400; // segundos
const MINUTO = 60_000;

const hex = (b: Uint8Array) => Array.from(b, (n) => n.toString(16).padStart(2, '0')).join('');
const aleatorio = (n: number) => hex(crypto.getRandomValues(new Uint8Array(n)));
const huella = async (t: string) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))));

/** Seis cifras, todas igual de probables. */
function codigoNuevo(): string {
  const n = new Uint32Array(1);
  do crypto.getRandomValues(n); while (n[0]! >= 4_294_000_000);
  return String(n[0]! % 1_000_000).padStart(6, '0');
}

export type Paso = { ok: true } | { ok: false; mensaje: string; estado: number };
const no = (mensaje: string, estado = 400) => ({ ok: false as const, mensaje, estado });

/** Una misma conexión no puede gastar los correos de todos ni apartar todo el inventario. El margen es amplio: muchos celulares comparten una. */
const enPruebas = import.meta.env.MODE === 'pruebas';
const topes = { codigo: enPruebas ? 3 : 10, pedido: enPruebas ? 5 : 20 };
export async function excedeVisita(visita: string, tipo: keyof typeof topes): Promise<boolean> {
  if (!visita) return false;
  const dia = new Date().toISOString().slice(0, 10);
  const [r] = await env.DB.batch([
    env.DB.prepare('INSERT INTO codigos_visita (dia, visita, cantidad) VALUES (?1, ?2, 1) ON CONFLICT (dia, visita) DO UPDATE SET cantidad = cantidad + 1 WHERE cantidad < ?3 RETURNING cantidad')
      .bind(dia, await huella(`${dia}|${tipo === 'codigo' ? '' : `${tipo}|`}${visita}|${env.TURNSTILE_CLAVE ?? ''}`), topes[tipo]),
    env.DB.prepare('DELETE FROM codigos_visita WHERE dia < ?').bind(dia),
  ]);
  return !r?.results.length;
}

/** Envía el código para entrar. Uno por minuto y cinco al día para cada correo. */
export async function enviarCodigo(valor: unknown, visita: string): Promise<Paso> {
  const correo = correoValido(valor);
  if (!correo) return no('Revisa el correo; parece incompleto.');
  if (await excedeVisita(visita, 'codigo')) return no('Pediste demasiados códigos hoy. Intenta de nuevo mañana.', 429);
  const ahora = Date.now();
  const codigo = codigoNuevo();
  const guardado = await env.DB.prepare(`INSERT INTO codigos (correo, huella, vence, enviado, desde) VALUES (?1, ?2, ?3, ?4, ?4)
    ON CONFLICT (correo) DO UPDATE SET huella = ?2, vence = ?3, intentos = 0, enviado = ?4,
      envios = CASE WHEN desde <= ?4 - 86400000 THEN 1 ELSE envios + 1 END, desde = CASE WHEN desde <= ?4 - 86400000 THEN ?4 ELSE desde END
    WHERE enviado <= ?4 - 60000 AND (envios < 5 OR desde <= ?4 - 86400000) RETURNING correo`)
    .bind(correo, await huella(`${correo}:${codigo}`), ahora + 10 * MINUTO, ahora).first();
  if (!guardado && await env.DB.prepare('SELECT 1 FROM codigos WHERE correo = ? AND envios >= 5 AND enviado <= ?').bind(correo, ahora - MINUTO).first()) return no('Ya pediste los 5 códigos de hoy. Intenta de nuevo mañana.', 429);
  if (!guardado) return no('Ya te enviamos un código. Revisa tu correo o espera unos minutos para pedir otro.', 429);
  if (!(await apartarCorreos(1))) return no('Por hoy no podemos enviar más códigos. Intenta de nuevo mañana.', 503);
  try {
    await enviarCorreo({
      to: [correo], subject: `${codigo} es tu código de Squishgt`,
      text: `Tu código para entrar a Squishgt es ${codigo}.\n\nVence en 10 minutos. No lo compartas con nadie.\nSi no lo pediste, ignora este correo.`,
    }, `codigo/${aleatorio(16)}`);
  } catch (e) {
    console.error('No se envió un código', e);
    await Promise.all([env.DB.prepare('DELETE FROM codigos WHERE correo = ?').bind(correo).run(), devolverCorreos(1)]);
    return no('No pudimos enviar el código. Intenta de nuevo en un momento.', 502);
  }
  return { ok: true };
}

/** Comprueba el código y abre la sesión. Crea la cuenta la primera vez. */
export async function entrar(d: Record<string, unknown>, cookies: AstroCookies): Promise<{ ok: true; nueva: boolean } | Extract<Paso, { ok: false }>> {
  const correo = correoValido(d.correo);
  const codigo = typeof d.codigo === 'string' ? d.codigo.replace(/\s/g, '') : '';
  const malo = no('El código no es correcto o ya venció.');
  if (!correo || !/^\d{6}$/.test(codigo)) return malo;
  const ahora = Date.now();
  const db = env.DB;
  // Cada intento cuenta antes de comparar: ni en paralelo se pasan de cinco.
  const intento = await db.prepare('UPDATE codigos SET intentos = intentos + 1 WHERE correo = ? AND vence > ? AND intentos < 5 RETURNING huella').bind(correo, ahora).first<{ huella: string }>();
  const esperada = await huella(`${correo}:${codigo}`);
  if (intento?.huella !== esperada) return malo;
  // Sirve una sola vez.
  if (!(await db.prepare("UPDATE codigos SET huella = '', vence = 0 WHERE correo = ? AND huella = ? RETURNING correo").bind(correo, esperada).first())) return malo;

  const id = crypto.randomUUID();
  await db.prepare('INSERT INTO cuentas (id, correo, avisos, baja, invitacion, ultimo_aviso) VALUES (?, ?, ?, ?, ?, (SELECT COALESCE(MAX(id), 0) FROM avisos)) ON CONFLICT (correo) DO UPDATE SET avisos = MAX(avisos, excluded.avisos), invitacion = COALESCE(invitacion, excluded.invitacion)')
    .bind(id, correo, +(d.avisos === true), aleatorio(24), aleatorio(5)).run();
  const cuenta = (await db.prepare('SELECT id FROM cuentas WHERE correo = ?').bind(correo).first<string>('id'))!;
  const sesion = aleatorio(32);
  await db.batch([
    db.prepare('INSERT INTO sesiones (huella, cuenta, vence) VALUES (?, ?, ?)').bind(await huella(sesion), cuenta, ahora + DURACION * 1000),
    db.prepare('DELETE FROM sesiones WHERE vence < ?').bind(ahora),
    db.prepare('DELETE FROM codigos WHERE enviado < ?').bind(ahora - 24 * 60 * MINUTO),
  ]);
  cookies.set(GALLETA, sesion, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: DURACION });
  return { ok: true, nueva: cuenta === id };
}

const sesionDe = async (cookies: AstroCookies) => {
  const s = cookies.get(GALLETA)?.value;
  return s && /^[0-9a-f]{64}$/.test(s) ? huella(s) : null;
};

/** Identificador de la cuenta que tiene la sesión abierta, o null. */
export async function cuentaDe(cookies: AstroCookies): Promise<string | null> {
  const s = await sesionDe(cookies);
  return s ? env.DB.prepare('SELECT cuenta FROM sesiones WHERE huella = ? AND vence > ?').bind(s, Date.now()).first<string>('cuenta') : null;
}

const fotoValida = (foto: string): Foto => (Object.hasOwn(fotos, foto) ? foto as Foto : fotoInicial);

export async function fotoCuenta(cookies: AstroCookies): Promise<Foto | null> {
  const s = await sesionDe(cookies);
  const foto = s && await env.DB.prepare('SELECT c.foto FROM sesiones s JOIN cuentas c ON c.id = s.cuenta WHERE s.huella = ? AND s.vence > ?').bind(s, Date.now()).first<string>('foto');
  return foto ? fotoValida(foto) : null;
}

export async function datosCuenta(id: string): Promise<DatosCuenta | null> {
  const [c, m] = await env.DB.batch([
    env.DB.prepare('SELECT correo, nombre, foto, puntos, avisos, invitacion FROM cuentas WHERE id = ?').bind(id),
    env.DB.prepare("SELECT CASE WHEN motivo LIKE 'recomendacion%' THEN '' ELSE referencia END AS referencia, motivo, cantidad, creado FROM movimientos WHERE cuenta = ? ORDER BY id DESC LIMIT 30").bind(id),
  ]);
  const fila = c?.results[0] as (Omit<DatosCuenta, 'avisos' | 'movimientos'> & { avisos: number }) | undefined;
  return fila ? { ...fila, foto: fotoValida(fila.foto), avisos: !!fila.avisos, movimientos: (m?.results ?? []) as DatosCuenta['movimientos'] } : null;
}

export async function guardarCuenta(id: string, d: Record<string, unknown>): Promise<Paso> {
  const nombre = typeof d.nombre === 'string' ? d.nombre.trim().replace(/\s+/g, ' ') : '';
  if (nombre.length < 2 || nombre.length > 40) return no('Escribe tu nombre, de 2 a 40 letras.');
  if (typeof d.foto !== 'string' || !Object.hasOwn(fotos, d.foto)) return no('Elige una foto de perfil.');
  await env.DB.prepare('UPDATE cuentas SET nombre = ?, foto = ?, avisos = ? WHERE id = ?').bind(nombre, d.foto as Foto, +(d.avisos === true), id).run();
  return { ok: true };
}

export async function salir(cookies: AstroCookies): Promise<void> {
  const s = await sesionDe(cookies);
  if (s) await env.DB.prepare('DELETE FROM sesiones WHERE huella = ?').bind(s).run();
  cookies.delete(GALLETA, { path: '/', secure: true });
}

/** Borra la cuenta, sus sesiones y sus puntos. Los pedidos quedan, sin relación con ella. */
export async function eliminarCuenta(id: string, cookies: AstroCookies): Promise<void> {
  await env.DB.batch([
    env.DB.prepare('UPDATE pedidos SET cuenta = NULL WHERE cuenta = ?').bind(id),
    env.DB.prepare('UPDATE pedidos SET recomienda = NULL WHERE recomienda = ?').bind(id),
    env.DB.prepare('DELETE FROM codigos WHERE correo = (SELECT correo FROM cuentas WHERE id = ?)').bind(id),
    env.DB.prepare('DELETE FROM cuentas WHERE id = ?').bind(id),
  ]);
  cookies.delete(GALLETA, { path: '/', secure: true });
}
