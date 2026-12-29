import type { Articulo, Variante } from '@/shared/tipos';
import { ruta } from '@/shared/ruta';
import { activos } from './catalogo';

export const imagenes = (v: Variante): string[] => v.fotos.map((f) => ruta(f));

/** Cada foto tiene una versión pequeña terminada en "-m.webp". */
export const miniatura = (foto: string) => foto.replace(/\.webp$/, '-m.webp');

export const articulos: Articulo[] = activos.flatMap((p) =>
  p.variantes.map((v) => ({
    id: v.id, slug: p.slug, nombre: p.nombre, variante: v.nombre,
    precio: v.precio, existencias: v.existencias, existenciasTotales: p.existenciasTotales, imagen: ruta(miniatura(v.fotos[0])),
  })),
);
