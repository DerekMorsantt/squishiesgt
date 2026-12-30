/** Fotos de perfil: Zoe con accesorios y poses. Los archivos están en public/zoe. */
export const fotos = {
  mono: 'con moño', lentes: 'con lentes', dormida: 'dormida', guino: 'guiñando un ojo', abrazo: 'con su squishy', musica: 'con audífonos',
  reina: 'con corona', timida: 'tímida', conejita: 'conejita', gatita: 'gatita', osita: 'osita', ranita: 'ranita',
  unicornio: 'unicornio', pastelito: 'pastelito', abejita: 'abejita', reno: 'reno', nieve: 'muñeca de nieve', brujita: 'brujita',
} as const;
export type Foto = keyof typeof fotos;
/** La de quien no ha elegido, o eligió una que ya no está. */
export const fotoInicial: Foto = 'mono';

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
