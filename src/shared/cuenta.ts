/** Fotos de perfil: Zoe con accesorios y poses. Los archivos están en public/zoe. */
export const fotos = {
  saluda: 'saludando', lentes: 'con lentes', sol: 'con lentes de sol', dormida: 'dormida', guino: 'guiñando un ojo', abrazo: 'con su squishy', musica: 'con audífonos',
  mono: 'con moño', reina: 'con corona', fiesta: 'de fiesta', salta: 'saltando', timida: 'tímida', chef: 'chef', lee: 'leyendo',
} as const;
export type Foto = keyof typeof fotos;

export interface DatosCuenta {
  correo: string;
  nombre: string;
  foto: Foto;
  puntos: number;
  avisos: boolean;
  /** Referencia y clave de sus pedidos, para verlos desde cualquier dispositivo. */
  pedidos: { ref: string; clave: string }[];
  movimientos: { referencia: string; motivo: 'compra' | 'canje' | 'devolucion'; cantidad: number; creado: string }[];
}

export function correoValido(valor: unknown): string | null {
  const c = typeof valor === 'string' ? valor.trim().toLowerCase() : '';
  return c.length <= 120 && /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/.test(c) ? c : null;
}
