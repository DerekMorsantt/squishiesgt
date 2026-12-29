import { esVideo, maximoVideo } from '@/shared/video';

/**
 * Revisa el video antes de subirlo y borra la ubicación que guardan los
 * teléfonos: cambia sus números por ceros, sin alterar el tamaño del archivo.
 */
export async function prepararVideo(archivo: File): Promise<{ video: Blob } | { mensaje: string }> {
  if (archivo.size > maximoVideo) return { mensaje: 'El video pesa más de 25 MB. Use uno más corto, de unos 10 segundos.' };
  const bytes = new Uint8Array(await archivo.arrayBuffer());
  if (!esVideo(bytes)) return { mensaje: 'Use un video MP4 o MOV.' };
  const texto = new TextDecoder('latin1').decode(bytes);
  if (/hvc1|hev1/.test(texto)) return { mensaje: 'Ese formato no se ve en todos los teléfonos. En iPhone, elija Ajustes, Cámara, Formatos, «El más compatible» y grabe de nuevo.' };
  for (const m of texto.matchAll(/[+-]\d{2}\.\d{2,}[+-]\d{3}\.\d{2,}(?:[+-]\d+\.\d+)?/g)) {
    for (let i = m.index; i < m.index + m[0].length; i++) if (bytes[i]! >= 48 && bytes[i]! <= 57) bytes[i] = 48;
  }
  return { video: new Blob([bytes], { type: 'video/mp4' }) };
}
