import { pagaAntes } from './reglas';
import type { EstadoPedido, Pedido } from './tipos';

const siguientes: Record<EstadoPedido, EstadoPedido[]> = {
  recibido: ['preparando', 'cancelado'],
  preparando: ['enviado', 'cancelado'],
  enviado: ['en-transito', 'entregado', 'devuelto'],
  'en-transito': ['entregado', 'devuelto'],
  'pago-confirmado': ['entregado', 'devuelto'],
  entregado: ['devuelto'],
  cancelado: [],
  devuelto: [],
};

type Datos = Pick<Pedido, 'estado' | 'metodo' | 'entrega'> & { datos?: Pick<Pedido['datos'], 'recibe'> };
const antes = (p: Pick<Datos, 'entrega' | 'datos'>) => pagaAntes(p.entrega, !!p.datos?.recibe);

/**
 * Con transferencia, el depósito se verifica antes de soltar el paquete:
 * por Forza o si recibe otra persona, antes de prepararlo; en los demás casos, al entregarlo.
 */
export function cambiosPermitidos(p: Datos): EstadoPedido[] {
  const { estado, metodo } = p;
  if (metodo !== 'transferencia') return siguientes[estado];
  if (antes(p)) {
    if (estado === 'recibido') return ['pago-confirmado', 'cancelado'];
    if (estado === 'pago-confirmado') return ['preparando', 'cancelado'];
    return siguientes[estado];
  }
  return ['enviado', 'en-transito'].includes(estado) ? siguientes[estado].map((e) => (e === 'entregado' ? 'pago-confirmado' : e)) : siguientes[estado];
}

/** Recorrido normal del pedido, para mostrarlo al cliente. */
export function camino(p: Omit<Datos, 'estado'>): EstadoPedido[] {
  if (p.metodo !== 'transferencia') return ['recibido', 'preparando', 'enviado', 'en-transito', 'entregado'];
  return antes(p)
    ? ['recibido', 'pago-confirmado', 'preparando', 'enviado', 'en-transito', 'entregado']
    : ['recibido', 'preparando', 'enviado', 'en-transito', 'pago-confirmado', 'entregado'];
}

/** Todavía se espera la transferencia de este pedido. */
export const esperaTransferencia = (p: Datos): boolean =>
  p.metodo === 'transferencia' && (antes(p) ? ['recibido'] : ['recibido', 'preparando', 'enviado', 'en-transito']).includes(p.estado);
