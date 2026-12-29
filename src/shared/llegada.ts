import type { Entrega } from './tipos';

const enGuatemala = (f: Date) => new Date(f.getTime() - 6 * 3600_000); // sin horario de verano

/** Tiempo estimado según el día del pedido. Jueves y viernes, Forza entrega después del fin de semana. */
export const tiempoEntrega = (entrega: Entrega, pedido: Date): string =>
  entrega === 'mensajero' ? 'Tiempo estimado de entrega: de 1 a 2 días.'
    : [4, 5].includes(enGuatemala(pedido).getUTCDay()) ? 'Entrega estimada: lunes o martes.' : 'Tiempo estimado de entrega: 2 días.';

/** Fecha aproximada en que llega un envío de Forza, según el día en que se envió. */
export function llegadaForza(enviado: Date): string {
  const local = enGuatemala(enviado);
  const dia = local.getUTCDay();
  const mas = (n: number) => new Date(local.getTime() + n * 86_400_000).toLocaleDateString('es-GT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(',', '');
  if (dia !== 4 && dia !== 5) return `el ${mas(2)}`;
  const lunes = dia === 4 ? 4 : 3;
  return `el ${mas(lunes)} o el ${mas(lunes + 1)}`;
}
