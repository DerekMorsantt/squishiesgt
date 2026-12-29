/**
 * Productos en existencia. Los precios se escriben en quetzales; con `null`
 * se muestra "Precio por confirmar".
 */
import type { Categoria, Producto, Variante } from '@/shared/tipos';

export const categorias: Categoria[] = [
  { slug: 'animales', nombre: 'Animales', descripcion: 'Figuras de animales para apretar y coleccionar' },
  { slug: 'comida', nombre: 'Comida', descripcion: 'Figuras inspiradas en alimentos. No son comestibles.' },
];

/** Filtros por tipo. Cada producto indica los suyos en `tipos`. */
export const tipos = [
  { slug: 'crunch', nombre: 'Crunch' },
  { slug: 'needoh', nombre: 'NeeDoh' },
  { slug: 'espuma', nombre: 'Espuma' },
  { slug: 'cera', nombre: 'Cera' },
  { slug: 'vaselina', nombre: 'Vaselina' },
  { slug: 'jumbos', nombre: 'Jumbos' },
];

const variante = (id: string, nombre: string, quetzales: number | null, existencias: number, ...fotos: [string, ...string[]]): Variante =>
  ({ id, nombre, precio: quetzales === null ? null : Math.round(quetzales * 100), existencias, fotos });

const piezas = 'Contiene piezas pequeñas. No apto para menores de 3 años.';

export const productos: Producto[] = [
  {
    slug: 'oso-gummy-bear', nombre: 'Oso Gummy Bear', categoria: 'animales', activo: true, tipos: ['needoh'], existenciasTotales: 5, destacado: true, nuevo: false,
    portada: 'productos/oso-gummy.webp', edad: '3+', aviso: piezas,
    descripcion: 'Oso transparente con figuras de frutas de colores en su interior. Incluye caja.',
    variantes: [
      variante('oso-gummy-bear-rosa', 'Rosa', 25, 5, 'productos/oso-gummy-rosa.webp', 'productos/oso-gummy.webp'),
      variante('oso-gummy-bear-celeste', 'Celeste', 25, 5, 'productos/oso-gummy-celeste.webp', 'productos/oso-gummy.webp'),
      variante('oso-gummy-bear-amarillo', 'Amarillo', 25, 5, 'productos/oso-gummy-amarillo.webp', 'productos/oso-gummy.webp'),
    ],
  },
  {
    slug: 'vaca-pinch-toy', nombre: 'Vaca Pinch Toy', categoria: 'animales', activo: true, tipos: ['espuma'], destacado: true, nuevo: false,
    portada: 'productos/ternera.webp', edad: '3+', aviso: 'Este producto no es comestible.',
    descripcion: 'Vaca blanca con manchas negras, para apretar y estirar. Incluye caja.',
    variantes: [variante('vaca-pinch-toy', '', 75, 2, 'productos/ternera.webp')],
  },
  {
    slug: 'cerezas-squishy', nombre: 'Cerezas Squishy', categoria: 'comida', activo: true, tipos: ['espuma'], destacado: true, nuevo: false,
    portada: 'productos/cerezas.webp', edad: '3+', aviso: piezas,
    descripcion: 'Par de cerezas suaves con tallo y hoja. Incluye caja.',
    variantes: [variante('cerezas-squishy', '', 50, 3, 'productos/cerezas.webp')],
  },
  {
    slug: 'barra-de-chocolate-squishy', nombre: 'Barra de Chocolate Squishy', categoria: 'comida', activo: true, tipos: ['espuma'], destacado: true, nuevo: false,
    portada: 'productos/chocolate.webp', edad: '6+', aviso: `Este producto no es comestible. ${piezas}`,
    descripcion: 'Squishy muy suave con forma de barra de chocolate.',
    variantes: [variante('barra-de-chocolate-squishy', '', 25, 11, 'productos/chocolate.webp')],
  },
];

export const activos = productos.filter((p) => p.activo);

/** Slugs que abarca una categoría: ella misma y sus subcategorías. */
export function abarca(slug: string): string[] {
  return [slug, ...categorias.filter((c) => c.superior === slug).map((c) => c.slug)];
}

export const principales = categorias.filter((c) => !c.superior);
