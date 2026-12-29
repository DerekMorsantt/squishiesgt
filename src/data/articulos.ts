import type { Articulo, Producto, Variante } from '@/shared/tipos';
import { ruta } from '@/shared/ruta';

export const imagenes = (v: Variante): string[] => v.fotos.map((f) => ruta(f));

/** Cada foto tiene una versión pequeña terminada en "-m". */
export const miniatura = (foto: string) => foto.replace(/\.(webp|jpg)$/, '-m.$1');

export const aArticulos = (productos: Producto[]): Articulo[] => productos.flatMap((p) =>
  p.variantes.map((v) => ({
    id: v.id, slug: p.slug, nombre: p.nombre, variante: v.nombre,
    precio: v.precio, existencias: v.existencias, existenciasTotales: p.existenciasTotales, imagen: ruta(miniatura(v.fotos[0])),
  })),
);
