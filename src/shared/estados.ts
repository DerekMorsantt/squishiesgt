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

type Datos = Pick<Pedido, 'estado' | 'metodo' | 'entrega'>;

/**
 * Con transferencia, el depósito se verifica antes de soltar el paquete:
 * por Forza, antes de prepararlo; con mensajero, al entregarlo.
 */
export function cambiosPermitidos({ estado, metodo, entrega }: Datos): EstadoPedido[] {
  if (metodo !== 'transferencia') return siguientes[estado];
  if (entrega === 'forza') {
    if (estado === 'recibido') return ['pago-confirmado', 'cancelado'];
    if (estado === 'pago-confirmado') return ['preparando', 'cancelado'];
    return siguientes[estado];
  }
  return ['enviado', 'en-transito'].includes(estado) ? siguientes[estado].map((e) => (e === 'entregado' ? 'pago-confirmado' : e)) : siguientes[estado];
}

/** Recorrido normal del pedido, para mostrarlo al cliente. */
export function camino({ metodo, entrega }: Pick<Datos, 'metodo' | 'entrega'>): EstadoPedido[] {
  if (metodo !== 'transferencia') return ['recibido', 'preparando', 'enviado', 'en-transito', 'entregado'];
  return entrega === 'forza'
    ? ['recibido', 'pago-confirmado', 'preparando', 'enviado', 'en-transito', 'entregado']
    : ['recibido', 'preparando', 'enviado', 'en-transito', 'pago-confirmado', 'entregado'];
}

/** Todavía se espera la transferencia de este pedido. */
export const esperaTransferencia = ({ estado, metodo, entrega }: Datos): boolean =>
  metodo === 'transferencia' && (entrega === 'forza' ? ['recibido'] : ['recibido', 'preparando', 'enviado', 'en-transito']).includes(estado);
