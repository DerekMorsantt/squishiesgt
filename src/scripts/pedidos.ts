/**
 * Registro de pedidos. Con servidor, él recalcula precios, existencias y
 * total antes de aceptar. En la vista previa viven solo en este navegador.
 */
import type { DatosEntrega, Entrega, Linea, MetodoPago, Pedido } from '@/shared/tipos';
import { aceptaContraEntrega, cotizar, entregaPara, validarDatos } from '@/shared/reglas';
import { nuevaReferencia } from '@/shared/referencia';
import { ruta } from '@/shared/ruta';
import { catalogo } from './carrito';
import { miCuenta } from './cuenta';
import { olvidarRecomendacion, recomendacion } from './recomendado';

const CLAVE = 'squishiesgt:pedidos-prueba';

function todos(): Pedido[] {
  try {
    const p: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    return Array.isArray(p) ? (p as Pedido[]).map((x) => ({ ...x, descuento: x.descuento ?? 0, recargo: x.recargo ?? 0, canje: x.canje ?? 0 })) : [];
  } catch { return []; }
}
const escribir = (lista: Pedido[]) => localStorage.setItem(CLAVE, JSON.stringify(lista.slice(0, 50)));

export interface Solicitud { claveUnica: string; lineas: Linea[]; datos: DatosEntrega; metodo: MetodoPago; totalVisto: number; conPuntos?: boolean }
export type Resultado = { ok: true; pedido: Pedido } | { ok: false; mensaje: string };

const conServidor = import.meta.env.PUBLIC_SERVIDOR === '1';
const mensajeDe = async (r: Response) => ((await r.json().catch(() => ({}))) as { mensaje?: string }).mensaje ?? 'No pudimos completar la solicitud. Intenta de nuevo.';

/** Con servidor, este dispositivo guarda solo la referencia y la clave de cada pedido. */
const LLAVES = 'squishiesgt:mis-pedidos';
interface Llave { ref: string; clave: string }
function llaves(): Llave[] {
  try {
    const l: unknown = JSON.parse(localStorage.getItem(LLAVES) ?? '[]');
    return Array.isArray(l) ? l.filter((x): x is Llave => typeof x?.ref === 'string' && typeof x?.clave === 'string') : [];
  } catch { return []; }
}
function recordar(p: Pedido): void {
  const lista = [{ ref: p.referencia, clave: p.claveUnica }, ...llaves().filter((l) => l.ref !== p.referencia)];
  try { localStorage.setItem(LLAVES, JSON.stringify(lista.slice(0, 50))); } catch { /* el pedido ya quedó registrado */ }
}

/** Pedidos hechos en este dispositivo, del más reciente al más antiguo. */
export async function misPedidos(): Promise<Pedido[]> {
  if (!conServidor) return todos();
  // Con la sesión abierta se suman los que hizo desde otros dispositivos.
  const cuenta = await miCuenta().catch(() => null);
  const suyos = new Map([...(cuenta?.pedidos ?? []), ...llaves()].map((l) => [l.ref, l]));
  const r = await Promise.allSettled([...suyos.values()].map((l) => buscar(l.ref, l.clave)));
  // Si uno falla se muestran los demás; solo es un error cuando fallan todos.
  if (r.length && r.every((x) => x.status === 'rejected')) throw new Error('pedidos');
  return r.flatMap((x) => (x.status === 'fulfilled' && x.value ? [x.value] : [])).sort((a, b) => b.creado.localeCompare(a.creado));
}
export const muestraEstado = conServidor;

/** Adelanta la comprobación contra robots mientras el cliente revisa su pedido. */
export function preparar(): void {
  if (conServidor) void import('./robot').then((m) => m.preparar()).catch(() => { /* se reintenta al confirmar */ });
}

/** `caja`: dónde aparece la casilla si hay que confirmar que es una persona. */
export async function crear(s: Solicitud, caja: HTMLElement): Promise<Resultado> {
  if (conServidor) {
    const { pase, sinPase } = await import('./robot');
    const robot = await pase('pedido', caja);
    if (!robot) return { ok: false, mensaje: sinPase };
    const r = await fetch(ruta('/api/pedidos/'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...s, robot, recomendado: recomendacion() }) });
    if (!r.ok) return { ok: false, mensaje: await mensajeDe(r) };
    const { pedido } = (await r.json()) as { pedido: Pedido };
    recordar(pedido);
    olvidarRecomendacion();
    return { ok: true, pedido };
  }
  const previo = todos().find((p) => p.claveUnica === s.claveUnica);
  if (previo) return { ok: true, pedido: previo };

  const { datos, errores } = validarDatos(s.datos);
  const entrega: Entrega | null = entregaPara(datos.departamento, datos.municipio);
  if (Object.keys(errores).length || !entrega) return { ok: false, mensaje: 'Revisa tus datos de entrega.' };

  const c = cotizar(s.lineas, await catalogo(), entrega, s.metodo);
  if (!c.lineas.length) return { ok: false, mensaje: 'Tu carrito está vacío.' };
  if (c.avisos.length || c.total !== s.totalVisto) return { ok: false, mensaje: 'Cambió un precio o la disponibilidad. Revisa tu pedido otra vez.' };
  if (s.metodo === 'contra-entrega' && !aceptaContraEntrega(entrega, c.total)) return { ok: false, mensaje: 'Este pedido solo se puede pagar por transferencia.' };

  const pedido: Pedido = {
    referencia: nuevaReferencia(), claveUnica: s.claveUnica, creado: new Date().toISOString(),
    estado: 'recibido',
    entrega, metodo: s.metodo, datos, lineas: c.lineas, subtotal: c.subtotal, descuento: c.descuento, canje: 0, recargo: c.recargo, envio: c.envio, total: c.total,
    porConfirmar: c.faltanPrecios || c.envio === null,
  };
  try { escribir([pedido, ...todos()]); } catch { return { ok: false, mensaje: 'Tu navegador no permite guardar el pedido de prueba.' }; }
  return { ok: true, pedido };
}

export async function buscar(ref: string, clave: string): Promise<Pedido | undefined> {
  if (!conServidor) return todos().find((p) => p.referencia === ref);
  const r = await fetch(ruta(`/api/pedidos/${encodeURIComponent(ref)}/`), { headers: { 'X-Clave': clave } });
  if (r.status === 404) return undefined;
  if (!r.ok) throw new Error('pedido');
  return ((await r.json()) as { pedido: Pedido }).pedido;
}
