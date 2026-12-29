/** Horario en que el cliente puede recibir: «todo» o «8-17» (horas de 0 a 23). */
export const TODO_EL_DIA = 'todo';
export const horas = { desde: 8, hasta: 17 } as const;

export const hora = (h: number): string => `${h % 12 || 12}:00 ${h < 12 ? 'a. m.' : 'p. m.'}`;

export function horarioValido(valor: string): boolean {
  if (valor === TODO_EL_DIA) return true;
  const [, a, b] = /^(\d{1,2})-(\d{1,2})$/.exec(valor) ?? [];
  return a !== undefined && Number(a) >= horas.desde && Number(a) < Number(b) && Number(b) <= horas.hasta;
}

/** Los pedidos anteriores a esta opción no lo tienen. */
export function textoHorario(valor: string | undefined): string {
  if (!valor || !horarioValido(valor)) return '';
  if (valor === TODO_EL_DIA) return 'Disponible todo el día';
  const [a, b] = valor.split('-').map(Number);
  return `De ${hora(a!)} a ${hora(b!)}`;
}
