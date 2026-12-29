import type { Articulo, Producto, Variante } from '@/shared/tipos';
import { cajaSorpresa, porConfirmar, tipos } from '@/data/catalogo';
import { ruta } from '@/shared/ruta';

export const imagenes = (v: Variante): string[] => v.fotos.map((f) => ruta(f));

/** Cada foto tiene una versión pequeña terminada en "-m". */
export const miniatura = (foto: string) => foto.replace(/\.(webp|jpg)$/, '-m.$1');

export const aArticulos = (productos: Producto[]): Articulo[] => productos.flatMap((p) =>
  p.variantes.map((v) => ({
    id: v.id, slug: p.slug, nombre: p.nombre, variante: v.nombre,
    precio: v.precio, existencias: v.existencias, existenciasTotales: p.existenciasTotales, imagen: ruta(miniatura(v.fotos[0])),
    categoria: p.categoria, tipos: p.tipos, ...(p.preventa ? { preventa: p.preventa } : {}),
  })),
);

/** Cómo se llaman las opciones de un producto. */
export const nombreOpcion = (p: Pick<Producto, 'estilos'>) => (p.estilos ? 'estilo' : 'color');

/** Lo que las tarjetas muestran de un producto. */
export function resumen(p: Producto) {
  const precios = p.variantes.map((v) => v.precio).filter((x) => x !== null);
  const existencias = p.variantes.reduce((t, v) => t + v.existencias, 0);
  const pendiente = p.variantes.every(porConfirmar);
  const nombresTipo = tipos.filter((t) => p.tipos.includes(t.slug)).map((t) => t.nombre);
  const minimo = precios.length ? Math.min(...precios) : null;
  return {
    antes: p.variantes.find((v) => v.precio === minimo)?.precioAntes ?? null,
    existencias, pendiente, nombresTipo,
    agotado: existencias < 1 && !pendiente,
    minimo,
    variosPrecios: new Set(precios).size > 1,
    comprable: p.variantes.find((v) => v.existencias > 0) ?? p.variantes[0],
    detalles: [...nombresTipo, p.slug === cajaSorpresa ? 'Tú eliges el monto' : p.variantes.length > 1 && `${p.variantes.length} ${p.estilos ? 'estilos' : 'colores'}`].filter(Boolean).join(', '),
  };
}
