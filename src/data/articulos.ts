import type { Articulo, Variante } from '@/shared/tipos';
import { ruta } from '@/shared/ruta';
import { activos } from './catalogo';

export const imagenes = (v: Variante): string[] =>
  v.fotos?.length ? v.fotos.map((f) => ruta(f)) : [ruta(`/arte/${v.id}.svg`)];

export const articulos: Articulo[] = activos.flatMap((p) =>
  p.variantes.map((v) => ({
    id: v.id, slug: p.slug, nombre: p.nombre, variante: v.nombre,
    precio: v.precio, existencias: v.existencias, imagen: imagenes(v)[0] ?? '',
  })),
);
