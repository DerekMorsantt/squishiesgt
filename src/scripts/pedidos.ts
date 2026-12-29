/**
 * Registro de pedidos. Con servidor, él recalcula precios, existencias y
 * total antes de aceptar. En la vista previa viven solo en este navegador.
 */
import type { DatosEntrega, Entrega, Linea, MetodoPago, Pedido } from '@/shared/tipos';
import { aceptaContraEntrega, cotizar, entregaPara, validarDatos } from '@/shared/reglas';
import { nuevaReferencia } from '@/shared/referencia';
import { ruta } from '@/shared/ruta';
import { catalogo } from './carrito';

const CLAVE = 'squishiesgt:pedidos-prueba';

function todos(): Pedido[] {
  try {
    const p: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    return Array.isArray(p) ? (p as Pedido[]).map((x) => ({ ...x, descuento: x.descuento ?? 0, recargo: x.recargo ?? 0 })) : [];
  } catch { return []; }
}
const escribir = (lista: Pedido[]) => localStorage.setItem(CLAVE, JSON.stringify(lista.slice(0, 20)));

export interface Solicitud { claveUnica: string; lineas: Linea[]; datos: DatosEntrega; metodo: MetodoPago; totalVisto: number }
export type Resultado = { ok: true; pedido: Pedido } | { ok: false; mensaje: string };

const conServidor = import.meta.env.PUBLIC_SERVIDOR === '1';
const mensajeDe = async (r: Response) => ((await r.json().catch(() => ({}))) as { mensaje?: string }).mensaje ?? 'No pudimos completar la solicitud. Intente de nuevo.';

export async function crear(s: Solicitud): Promise<Resultado> {
  if (conServidor) {
    const r = await fetch(ruta('/api/pedidos/'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(s) });
    return r.ok ? { ok: true, pedido: ((await r.json()) as { pedido: Pedido }).pedido } : { ok: false, mensaje: await mensajeDe(r) };
  }
  const previo = todos().find((p) => p.claveUnica === s.claveUnica);
  if (previo) return { ok: true, pedido: previo };

  const { datos, errores } = validarDatos(s.datos);
  const entrega: Entrega | null = entregaPara(datos.departamento, datos.municipio);
  if (Object.keys(errores).length || !entrega) return { ok: false, mensaje: 'Revise sus datos de entrega.' };

  const c = cotizar(s.lineas, await catalogo(), entrega, s.metodo);
  if (!c.lineas.length) return { ok: false, mensaje: 'Su carrito está vacío.' };
  if (c.avisos.length || c.total !== s.totalVisto) return { ok: false, mensaje: 'Cambió un precio o la disponibilidad. Revise su pedido otra vez.' };
  if (s.metodo === 'contra-entrega' && !aceptaContraEntrega(entrega, c.total, !!datos.recibe)) return { ok: false, mensaje: 'Este pedido solo se puede pagar por transferencia.' };

  const pedido: Pedido = {
    referencia: nuevaReferencia(), claveUnica: s.claveUnica, creado: new Date().toISOString(),
    estado: 'recibido',
    entrega, metodo: s.metodo, datos, lineas: c.lineas, subtotal: c.subtotal, descuento: c.descuento, recargo: c.recargo, envio: c.envio, total: c.total,
    porConfirmar: c.faltanPrecios || c.envio === null,
  };
  try { escribir([pedido, ...todos()]); } catch { return { ok: false, mensaje: 'Su navegador no permite guardar el pedido de prueba.' }; }
  return { ok: true, pedido };
}

export async function buscar(ref: string, clave: string): Promise<Pedido | undefined> {
  if (!conServidor) return todos().find((p) => p.referencia === ref);
  const r = await fetch(ruta(`/api/pedidos/${encodeURIComponent(ref)}/`), { headers: { 'X-Clave': clave } });
  if (r.status === 404) return undefined;
  if (!r.ok) throw new Error('pedido');
  return ((await r.json()) as { pedido: Pedido }).pedido;
}
