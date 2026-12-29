/** Reduce la foto en el teléfono antes de enviarla: sube rápido y no guarda la ubicación. */
export async function reducir(imagen: ImageBitmap, lado: number): Promise<Blob> {
  const escala = Math.min(1, lado / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  const ctx = lienzo.getContext('2d')!;
  ctx.fillStyle = '#fff'; // las transparencias quedan en blanco
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  return new Promise((si, no) => lienzo.toBlob((b) => (b ? si(b) : no(new Error('foto'))), 'image/jpeg', 0.85));
}

/** null si el navegador no puede leerla. */
export const abrirFoto = (archivo: File): Promise<ImageBitmap | null> => createImageBitmap(archivo, { imageOrientation: 'from-image' }).catch(() => null);
