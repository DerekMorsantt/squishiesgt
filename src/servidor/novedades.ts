import { env } from 'cloudflare:workers';
import { importJWK, SignJWT, type JWK } from 'jose';
import { miniatura } from '@/data/articulos';
import { fotoInicial } from '@/shared/cuenta';
import type { Producto } from '@/shared/tipos';
import { apartarCorreos, correoActivo, correosDisponibles, devolverCorreos, enviarCorreo, type Correo } from './correo';
import { productosAlDia } from './fuente';

/** Servicios de notificaciones de Google, Mozilla, Apple y Microsoft: a ningún otro sitio se envía nada. */
const servicios = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
const maximoDispositivos = 5000;

const llave = (): (JWK & { x: string; y: string }) | null => {
  try { const k = JSON.parse(env.AVISOS_LLAVE ?? '') as JWK; return k.x && k.y && k.d ? (k as JWK & { x: string; y: string }) : null; } catch { return null; }
};
/** Llave pública que pide el navegador. null si las notificaciones no están configuradas. */
export function llavePublica(): string | null {
  const k = llave();
  if (!k) return null;
  const crudo = (t: string) => atob(t.replaceAll('-', '+').replaceAll('_', '/'));
  return btoa(`\x04${crudo(k.x)}${crudo(k.y)}`).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function direccionValida(valor: unknown): string | null {
  if (typeof valor !== 'string' || valor.length > 1000) return null;
  try {
    const u = new URL(valor);
    if (import.meta.env.MODE === 'pruebas' && u.origin === 'http://127.0.0.1:4333') return u.href;
    return u.protocol === 'https:' && !u.port && !u.username && servicios.test(u.hostname) ? u.href : null;
  } catch { return null; }
}

export async function agregarDispositivo(direccion: string): Promise<boolean> {
  const r = await env.DB.prepare('INSERT INTO dispositivos (direccion, ultimo_aviso) SELECT ?1, (SELECT COALESCE(MAX(id), 0) FROM avisos) WHERE (SELECT COUNT(*) FROM dispositivos) < ?2 OR EXISTS (SELECT 1 FROM dispositivos WHERE direccion = ?1) ON CONFLICT (direccion) DO UPDATE SET direccion = ?1 RETURNING direccion').bind(direccion, maximoDispositivos).first();
  return !!r;
}
export const quitarDispositivo = (direccion: string) => env.DB.prepare('DELETE FROM dispositivos WHERE direccion = ?').bind(direccion).run();

/** Deja de enviar correos a la cuenta dueña de esa clave. */
export async function darDeBaja(clave: string): Promise<void> {
  if (/^[0-9a-f]{48}$/.test(clave)) await env.DB.prepare('UPDATE cuentas SET avisos = 0 WHERE baja = ?').bind(clave).run();
}

export interface Aviso { id: number; titulo: string; texto: string; productos: string; creado: string }
export const ultimoAviso = () => env.DB.prepare('SELECT * FROM avisos ORDER BY id DESC LIMIT 1').first<Aviso>();

export async function crearAviso(d: Record<string, unknown>): Promise<number | string> {
  const titulo = String(d.titulo ?? '').trim();
  const texto = String(d.texto ?? '').trim();
  if (titulo.length < 3 || titulo.length > 60) return 'Escriba un título de 3 a 60 letras.';
  if (texto.length < 3 || texto.length > 160) return 'Escriba un mensaje de 3 a 160 letras.';
  const pedidos = Array.isArray(d.productos) ? d.productos : [];
  const productos = (await productosAlDia()).filter((p) => pedidos.includes(p.slug)).slice(0, 6).map((p) => p.slug);
  // Doble clic: el mismo aviso no se crea dos veces.
  const id = await env.DB.prepare(`INSERT INTO avisos (titulo, texto, productos) SELECT ?1, ?2, ?3
    WHERE NOT EXISTS (SELECT 1 FROM avisos WHERE titulo = ?1 AND texto = ?2 AND creado > datetime('now', '-10 minutes')) RETURNING id`).bind(titulo, texto, JSON.stringify(productos)).first<number>('id');
  return id ?? 'Ya envió este mismo aviso hace unos minutos.';
}

const escapar = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function correoDe(a: Aviso, productos: Producto[], correo: string, baja: string, origen: string): Correo {
  const dejar = `${origen}/baja/?clave=${baja}`;
  const enlace = (p: Producto) => `${origen}/producto/${p.slug}/`;
  // Las fotos sin fondo tienen una copia para correos, hecha al compilar (astro.config.mjs).
  const foto = (p: Producto) => new URL(miniatura(p.portada).replace(/^productos\/(.+)-m\.webp$/, 'correo/$1.jpg'), `${origen}/`).href;
  return {
    to: [correo], subject: a.titulo, // Con estos dos, Gmail muestra su propio botón para cancelar la suscripción.
    headers: { 'List-Unsubscribe': `<${origen}/api/baja/?clave=${baja}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    text: [a.texto, '', ...productos.map((p) => `${p.nombre}: ${enlace(p)}`), '', `Ver la tienda: ${origen}/#nuevos`, '', `Si ya no quieres recibir estos avisos: ${dejar}`].join('\n'),
    html: `<!doctype html><html lang="es"><body style="margin:0;background:#efe9f3;font-family:Arial,sans-serif;color:#33294a"><div style="max-width:520px;margin:0 auto;padding:24px 16px"><div style="background:#fff;border-radius:24px;padding:28px 24px;text-align:center"><img src="${origen}/zoe/${fotoInicial}.webp" alt="Zoe" width="88" height="88" style="border-radius:50%"><h1 style="font-size:26px;margin:16px 0 8px">${escapar(a.titulo)}</h1><p style="font-size:17px;line-height:1.5;margin:0 0 20px">${escapar(a.texto)}</p>${productos.map((p) => `<a href="${enlace(p)}" style="display:inline-block;width:45%;margin:0 1% 18px;vertical-align:top;color:#33294a;text-decoration:none;font-weight:bold"><img src="${foto(p)}" alt="" width="180" style="width:100%;max-width:180px;height:auto;border-radius:18px;margin-bottom:8px"><br>${escapar(p.nombre)}</a>`).join('')}<p style="margin:8px 0 0"><a href="${origen}/#nuevos" style="display:inline-block;background:#6f5a82;color:#fff;text-decoration:none;border-radius:99px;padding:14px 28px;font-size:17px;font-weight:bold">Ver lo nuevo</a></p></div><p style="font-size:13px;text-align:center;color:#5a5070">Recibes este correo porque lo pediste en Squishgt. <a href="${dejar}" style="color:#5a5070">Dejar de recibirlos</a></p></div></body></html>`,
  };
}

export interface Avance { telefonos: number; correos: number; detenido?: string }

/**
 * Envía un aviso por partes: el panel la llama hasta que no falte nadie.
 * Cada persona se marca antes de enviarle, así dos clics no le mandan dos veces.
 */
export async function continuarAviso(id: number, origen: string): Promise<Avance | null> {
  const db = env.DB;
  const a = await db.prepare('SELECT * FROM avisos WHERE id = ?').bind(id).first<Aviso>();
  if (!a) return null;
  let detenido: string | undefined;

  const k = llave();
  if (k) {
    const { results } = await db.prepare('UPDATE dispositivos SET ultimo_aviso = ?1 WHERE direccion IN (SELECT direccion FROM dispositivos WHERE ultimo_aviso < ?1 LIMIT 25) RETURNING direccion').bind(id).all<{ direccion: string }>();
    const privada = await importJWK(k, 'ES256');
    const publica = llavePublica();
    const firmas = new Map<string, Promise<string>>();
    const firma = (aud: string) => {
      if (!firmas.has(aud)) firmas.set(aud, new SignJWT({}).setProtectedHeader({ alg: 'ES256', typ: 'JWT' }).setAudience(aud).setSubject('https://squishgt.com').setExpirationTime('12h').sign(privada));
      return firmas.get(aud)!;
    };
    const idas = await Promise.all(results.map(async ({ direccion }) => {
      try {
        // Va sin contenido: el teléfono pide el texto a la tienda al recibirlo.
        const r = await fetch(direccion, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10_000), headers: { Authorization: `vapid t=${await firma(new URL(direccion).origin)}, k=${publica}`, TTL: '86400', Urgency: 'normal' } });
        return r.status === 404 || r.status === 410 ? direccion : null;
      } catch { return null; }
    }));
    const cerradas = idas.filter((x) => x !== null);
    if (cerradas.length) await db.batch(cerradas.map((x) => db.prepare('DELETE FROM dispositivos WHERE direccion = ?').bind(x)));
  }

  if (correoActivo()) {
    const n = Math.min(50, await correosDisponibles());
    const { results } = n ? await db.prepare('UPDATE cuentas SET ultimo_aviso = ?1 WHERE id IN (SELECT id FROM cuentas WHERE avisos = 1 AND ultimo_aviso < ?1 ORDER BY creado LIMIT ?2) RETURNING id, correo, baja').bind(id, n).all<{ id: string; correo: string; baja: string }>() : { results: [] };
    if (results.length) {
      const slugs = JSON.parse(a.productos) as string[];
      const productos = slugs.length ? (await productosAlDia()).filter((p) => slugs.includes(p.slug)) : [];
      const devolver = () => db.batch(results.map((c) => db.prepare('UPDATE cuentas SET ultimo_aviso = ? WHERE id = ?').bind(id - 1, c.id)));
      if (!(await apartarCorreos(results.length))) await devolver();
      else {
        try { await enviarCorreo(results.map((c) => correoDe(a, productos, c.correo, c.baja, origen)), `aviso/${id}/${results[0]!.id}/${results.length}`); } catch (e) {
          console.error('No se envió el aviso', id, e);
          await Promise.all([devolver(), devolverCorreos(results.length)]);
          detenido = 'El servicio de correo no aceptó el envío. Intente de nuevo más tarde.';
        }
      }
    } else if (!n) detenido = 'Se llegó al límite de correos de hoy. Mañana puede continuar con los que faltan.';
  }
  const faltan = await pendientes(id);
  return { ...faltan, ...(detenido && faltan.correos ? { detenido } : {}) };
}

export async function pendientes(id: number): Promise<{ telefonos: number; correos: number }> {
  const [t, c] = await env.DB.batch<{ n: number }>([
    env.DB.prepare('SELECT COUNT(*) AS n FROM dispositivos WHERE ultimo_aviso < ?').bind(id),
    env.DB.prepare('SELECT COUNT(*) AS n FROM cuentas WHERE avisos = 1 AND ultimo_aviso < ?').bind(id),
  ]);
  return { telefonos: llave() ? t?.results[0]?.n ?? 0 : 0, correos: correoActivo() ? c?.results[0]?.n ?? 0 : 0 };
}
