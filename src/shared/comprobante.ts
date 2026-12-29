export const maximoComprobante = 5 * 1024 * 1024;

const empieza = (b: Uint8Array, firma: number[], desde = 0) => firma.every((n, i) => b[desde + i] === n);

/** Reconoce el archivo por su contenido, no por su nombre. */
export function tipoComprobante(b: Uint8Array): 'jpg' | 'png' | 'webp' | 'pdf' | null {
  if (empieza(b, [0xff, 0xd8, 0xff])) return 'jpg';
  if (empieza(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  if (empieza(b, [0x52, 0x49, 0x46, 0x46]) && empieza(b, [0x57, 0x45, 0x42, 0x50], 8)) return 'webp';
  if (empieza(b, [0x25, 0x50, 0x44, 0x46, 0x2d])) return 'pdf';
  return null;
}
