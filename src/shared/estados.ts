import type { EstadoPedido, Pedido } from './tipos';

const siguientes: Record<EstadoPedido, EstadoPedido[]> = {
  recibido: ['preparando', 'cancelado'],
  'pago-pendiente': ['pago-confirmado', 'cancelado'],
  'pago-confirmado': ['preparando', 'cancelado'],
  preparando: ['enviado', 'cancelado'],
  enviado: ['en-transito', 'entregado', 'devuelto'],
  'en-transito': ['entregado', 'devuelto'],
  entregado: ['devuelto'],
  cancelado: [],
  devuelto: [],
};

export const cambiosPermitidos = (p: Pick<Pedido, 'estado'>): EstadoPedido[] => siguientes[p.estado];
