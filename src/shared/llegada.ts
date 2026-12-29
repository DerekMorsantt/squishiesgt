/** Fecha aproximada en que llega un envío de Forza, según el día en que se envió. */
export function llegadaForza(enviado: Date): string {
  const local = new Date(enviado.getTime() - 6 * 3600_000); // Guatemala, sin horario de verano
  const dia = local.getUTCDay();
  const mas = (n: number) => new Date(local.getTime() + n * 86_400_000).toLocaleDateString('es-GT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(',', '');
  if (dia !== 4 && dia !== 5) return `el ${mas(2)}`;
  const lunes = dia === 4 ? 4 : 3;
  return `el ${mas(lunes)} o el ${mas(lunes + 1)}`;
}
