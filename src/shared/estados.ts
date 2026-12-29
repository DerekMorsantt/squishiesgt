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

/** Con transferencia, el depósito se verifica al entregar: sin pago confirmado no se marca como entregado. */
export const cambiosPermitidos = (p: Pick<Pedido, 'estado' | 'metodo'>): EstadoPedido[] =>
  p.metodo === 'transferencia' && ['enviado', 'en-transito'].includes(p.estado)
    ? siguientes[p.estado].map((e) => (e === 'entregado' ? 'pago-confirmado' : e))
    : siguientes[p.estado];

/** Todavía se espera la transferencia de este pedido. */
export const esperaTransferencia = (p: Pick<Pedido, 'estado' | 'metodo'>): boolean =>
  p.metodo === 'transferencia' && ['recibido', 'preparando', 'enviado', 'en-transito'].includes(p.estado);
