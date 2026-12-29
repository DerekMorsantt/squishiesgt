/**
 * Registro de pedidos de la VISTA PREVIA: vive solo en este navegador.
 * En Cloudflare se reemplaza por llamadas al servidor, que vuelve a
 * calcular precios, existencias y total antes de aceptar.
 */
import type { DatosEntrega, Entrega, Linea, MetodoPago, Pedido } from '@/shared/tipos';
import { aceptaContraEntrega, cotizar, entregaPara, validarDatos } from '@/shared/reglas';
import { catalogo } from './carrito';

const CLAVE = 'squishiesgt:pedidos-prueba';

function todos(): Pedido[] {
  try {
    const p: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    return Array.isArray(p) ? (p as Pedido[]) : [];
  } catch { return []; }
}
const escribir = (lista: Pedido[]) => localStorage.setItem(CLAVE, JSON.stringify(lista.slice(0, 20)));

function referencia(): string {
  const letras = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin 0/O ni 1/I/L
  const azar = crypto.getRandomValues(new Uint8Array(6));
  return `SQ-${[...azar].map((n) => letras[n % letras.length]).join('')}`;
}

export interface Solicitud { claveUnica: string; lineas: Linea[]; datos: DatosEntrega; metodo: MetodoPago; totalVisto: number }
export type Resultado = { ok: true; pedido: Pedido } | { ok: false; mensaje: string };

export async function crear(s: Solicitud): Promise<Resultado> {
  const previo = todos().find((p) => p.claveUnica === s.claveUnica);
  if (previo) return { ok: true, pedido: previo };

  const { datos, errores } = validarDatos(s.datos);
  const entrega: Entrega | null = entregaPara(datos.departamento, datos.municipio);
  if (Object.keys(errores).length || !entrega) return { ok: false, mensaje: 'Revise sus datos de entrega.' };

  const c = cotizar(s.lineas, await catalogo(), entrega);
  if (!c.lineas.length) return { ok: false, mensaje: 'Su carrito está vacío.' };
  if (c.avisos.length || c.total !== s.totalVisto) return { ok: false, mensaje: 'Cambió un precio o la disponibilidad. Revise su pedido otra vez.' };
  if (s.metodo === 'contra-entrega' && !aceptaContraEntrega(entrega, c.total)) return { ok: false, mensaje: 'Este total solo se puede pagar por transferencia.' };

  const pedido: Pedido = {
    referencia: referencia(), claveUnica: s.claveUnica, creado: new Date().toISOString(),
    estado: s.metodo === 'transferencia' ? 'pago-pendiente' : 'recibido',
    entrega, metodo: s.metodo, datos, lineas: c.lineas, subtotal: c.subtotal, envio: c.envio, total: c.total,
    porConfirmar: c.faltanPrecios || c.envio === null,
  };
  try { escribir([pedido, ...todos()]); } catch { return { ok: false, mensaje: 'Su navegador no permite guardar el pedido de prueba.' }; }
  return { ok: true, pedido };
}

export const buscar = (ref: string) => todos().find((p) => p.referencia === ref);

/** Guarda solo el nombre del archivo. El comprobante nunca confirma el pago. */
export function anotarComprobante(ref: string, archivo: string): void {
  escribir(todos().map((p) => (p.referencia === ref ? { ...p, comprobante: archivo } : p)));
}
