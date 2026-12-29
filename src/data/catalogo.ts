/**
 * Productos en existencia. Los precios se escriben en quetzales; con `null`
 * se muestra "Precio por confirmar".
 */
import type { Categoria, Producto, Variante } from '@/shared/tipos';

export const categorias: Categoria[] = [
  { slug: 'animales', nombre: 'Animales', descripcion: 'Figuras de animales para apretar y coleccionar' },
  { slug: 'comida', nombre: 'Comida', descripcion: 'Figuras inspiradas en alimentos. No son comestibles.' },
  { slug: 'objetos', nombre: 'Objetos', descripcion: 'Figuras de objetos del hogar en miniatura' },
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
const noComestible = 'Este producto no es comestible.';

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

  // Sin precio ni unidades: la tienda invita a consultar por WhatsApp hasta que se definan.
  {
    slug: 'platano-jumbo', nombre: 'Plátano Jumbo Squishy', categoria: 'comida', activo: true, tipos: ['jumbos', 'needoh'], destacado: false, nuevo: true,
    portada: 'productos/platano-jumbo.webp', edad: '6+', aviso: noComestible,
    descripcion: 'Plátano transparente de tamaño jumbo con figuras de frutas en su interior. Incluye caja.',
    variantes: [variante('platano-jumbo', '', null, 0, 'productos/platano-jumbo.webp')],
  },
  {
    slug: 'pierna-de-pollo', nombre: 'Pierna de Pollo Squishy', categoria: 'comida', activo: true, tipos: ['espuma'], destacado: false, nuevo: true,
    portada: 'productos/pierna-de-pollo.webp', edad: '3+', aviso: `${noComestible} ${piezas}`,
    descripcion: 'Pierna de pollo frito con textura crujiente a la vista, suave al apretar y con aroma. Incluye caja.',
    variantes: [variante('pierna-de-pollo', '', null, 0, 'productos/pierna-de-pollo.webp')],
  },
  {
    slug: 'fresa-squishy', nombre: 'Fresa Squishy', categoria: 'comida', activo: true, tipos: ['needoh'], destacado: false, nuevo: true,
    portada: 'productos/fresa.webp', edad: '', aviso: noComestible,
    descripcion: 'Fresa brillante con hojas verdes, para apretar y soltar.',
    variantes: [variante('fresa-squishy', '', null, 0, 'productos/fresa.webp')],
  },
  {
    slug: 'mantequilla-jumbo', nombre: 'Mantequilla Jumbo Squishy', categoria: 'comida', activo: true, tipos: ['jumbos', 'espuma'], destacado: false, nuevo: true,
    portada: 'productos/mantequilla-jumbo.webp', edad: '', aviso: noComestible,
    descripcion: 'Barra de mantequilla grande y suave, en presentación de 14 oz.',
    variantes: [variante('mantequilla-jumbo', '', null, 0, 'productos/mantequilla-jumbo.webp')],
  },
  {
    slug: 'mantequilla-squishy', nombre: 'Mantequilla Squishy', categoria: 'comida', activo: true, tipos: ['espuma'], destacado: false, nuevo: true,
    portada: 'productos/mantequilla.webp', edad: '3+', aviso: `${noComestible} ${piezas}`,
    descripcion: 'Barra de mantequilla pequeña y muy suave, que recupera su forma lentamente.',
    variantes: [variante('mantequilla-squishy', '', null, 0, 'productos/mantequilla.webp')],
  },
  {
    slug: 'colcha-squishy', nombre: 'Colcha Squishy', categoria: 'objetos', activo: true, tipos: ['espuma'], destacado: false, nuevo: true,
    portada: 'productos/colcha.webp', edad: '3+', aviso: '',
    descripcion: 'Colcha doblada y acolchada, muy suave al tacto. Incluye caja.',
    variantes: [
      variante('colcha-squishy-blanca', 'Blanca', null, 0, 'productos/colcha-blanca.webp', 'productos/colcha.webp'),
      variante('colcha-squishy-durazno', 'Durazno', null, 0, 'productos/colcha-durazno.webp', 'productos/colcha.webp'),
    ],
  },
  {
    slug: 'marshmallow-crunchy', nombre: 'Marshmallow Crunchy', categoria: 'comida', activo: true, tipos: ['crunch'], destacado: false, nuevo: true,
    portada: 'productos/marshmallow.webp', edad: '3+', aviso: `${noComestible} ${piezas}`,
    descripcion: 'Malvavisco de rayas que cruje suavemente al apretarlo. Incluye caja.',
    variantes: [
      variante('marshmallow-crunchy-rosado', 'Rosado', null, 0, 'productos/marshmallow-rosado.webp', 'productos/marshmallow.webp'),
      variante('marshmallow-crunchy-celeste', 'Celeste', null, 0, 'productos/marshmallow-celeste.webp', 'productos/marshmallow.webp'),
    ],
  },
  {
    slug: 'queso-squishy', nombre: 'Queso Squishy', categoria: 'comida', activo: true, tipos: ['espuma'], destacado: false, nuevo: true,
    portada: 'productos/queso.webp', edad: '3+', aviso: `${noComestible} ${piezas}`,
    descripcion: 'Cubo de queso con agujeros, suave y fácil de apretar. Incluye caja.',
    variantes: [variante('queso-squishy', '', null, 0, 'productos/queso.webp')],
  },
  {
    slug: 'bola-de-frutas', nombre: 'Bola de Frutas Squishy', categoria: 'comida', activo: true, tipos: ['needoh'], destacado: false, nuevo: true,
    portada: 'productos/bola-de-frutas.webp', edad: '6+', aviso: noComestible,
    descripcion: 'Bola transparente con rodajas de fruta en su interior. Incluye caja.',
    variantes: [
      variante('bola-de-frutas-pitahaya', 'Pitahaya', null, 0, 'productos/bola-de-frutas-pitahaya.webp', 'productos/bola-de-frutas.webp'),
      variante('bola-de-frutas-kiwi', 'Kiwi', null, 0, 'productos/bola-de-frutas-kiwi.webp', 'productos/bola-de-frutas.webp'),
      variante('bola-de-frutas-naranja', 'Naranja', null, 0, 'productos/bola-de-frutas-naranja.webp', 'productos/bola-de-frutas.webp'),
      variante('bola-de-frutas-fresa', 'Fresa', null, 0, 'productos/bola-de-frutas-fresa.webp', 'productos/bola-de-frutas.webp'),
    ],
  },
  {
    slug: 'frappe-squishy', nombre: 'Frappé Squishy', categoria: 'comida', activo: true, tipos: ['needoh'], destacado: false, nuevo: true,
    portada: 'productos/frappe.webp', edad: '', aviso: noComestible,
    descripcion: 'Vaso de frappé transparente con pajilla, relleno de piezas de colores.',
    variantes: [
      variante('frappe-squishy-naranja', 'Naranja', null, 0, 'productos/frappe-naranja.webp', 'productos/frappe.webp'),
      variante('frappe-squishy-morado', 'Morado', null, 0, 'productos/frappe-morado.webp', 'productos/frappe.webp'),
      variante('frappe-squishy-azul', 'Azul', null, 0, 'productos/frappe-azul.webp', 'productos/frappe.webp'),
      variante('frappe-squishy-rosado', 'Rosado', null, 0, 'productos/frappe-rosado.webp', 'productos/frappe.webp'),
    ],
  },
  {
    slug: 'perrito-blanco', nombre: 'Perrito Blanco Squishy', categoria: 'animales', activo: true, tipos: ['espuma'], destacado: false, nuevo: true,
    portada: 'productos/perrito-blanco.webp', edad: '6+', aviso: 'No apto para menores de 3 años.',
    descripcion: 'Perrito blanco sentado, con huellas negras en las patas. Incluye caja.',
    variantes: [variante('perrito-blanco', '', null, 0, 'productos/perrito-blanco.webp')],
  },
  {
    slug: 'mango-squishy', nombre: 'Mango Squishy', categoria: 'comida', activo: true, tipos: ['espuma'], destacado: false, nuevo: true,
    portada: 'productos/mango.webp', edad: '3+', aviso: noComestible,
    descripcion: 'Mango amarillo con hojas verdes, suave y con aroma. Incluye caja.',
    variantes: [variante('mango-squishy', '', null, 0, 'productos/mango.webp')],
  },
  {
    slug: 'cupcake-squishy', nombre: 'Cupcake Squishy', categoria: 'comida', activo: true, tipos: ['espuma'], destacado: false, nuevo: true,
    portada: 'productos/cupcake.webp', edad: '', aviso: noComestible,
    descripcion: 'Cupcake con crema, suave y de recuperación lenta. Incluye caja.',
    variantes: [
      variante('cupcake-squishy-rosado', 'Rosado', null, 0, 'productos/cupcake-rosado.webp', 'productos/cupcake.webp'),
      variante('cupcake-squishy-menta', 'Menta', null, 0, 'productos/cupcake-menta.webp', 'productos/cupcake.webp'),
      variante('cupcake-squishy-naranja', 'Naranja', null, 0, 'productos/cupcake-naranja.webp', 'productos/cupcake.webp'),
    ],
  },
  {
    slug: 'bun-sorpresa', nombre: 'Bun Sorpresa Arcoíris', categoria: 'animales', activo: true, tipos: ['needoh'], destacado: false, nuevo: true,
    portada: 'productos/bun-sorpresa.webp', edad: '3+', aviso: noComestible,
    descripcion: 'Bun con figura de unicornio en una canasta cerrada. El color es sorpresa: se descubre al abrirla.',
    variantes: [variante('bun-sorpresa', '', null, 0, 'productos/bun-sorpresa.webp')],
  },
  {
    slug: 'almohada-crunchy', nombre: 'Almohada Crunchy', categoria: 'objetos', activo: true, tipos: ['crunch'], destacado: false, nuevo: true,
    portada: 'productos/almohada.webp', edad: '3+', aviso: '',
    descripcion: 'Almohada en miniatura que cruje suavemente al apretarla. Incluye caja.',
    variantes: [
      variante('almohada-crunchy-blanca', 'Blanca', null, 0, 'productos/almohada-blanca.webp', 'productos/almohada.webp'),
      variante('almohada-crunchy-azul', 'Azul', null, 0, 'productos/almohada-azul.webp', 'productos/almohada.webp'),
    ],
  },
  {
    slug: 'pikachu-squishy', nombre: 'Pikachu Squishy', categoria: 'animales', activo: true, tipos: ['espuma'], destacado: false, nuevo: true,
    portada: 'productos/pikachu.webp', edad: '', aviso: '',
    descripcion: 'Figura de Pikachu para apretar, que recupera su forma rápidamente.',
    variantes: [variante('pikachu-squishy', '', null, 0, 'productos/pikachu.webp', 'productos/pikachu-caja.webp')],
  },
  {
    slug: 'nice-can', nombre: 'NeeDoh Nice Can', categoria: 'comida', activo: true, tipos: ['needoh'], destacado: false, nuevo: true,
    portada: 'productos/nice-can.webp', edad: '3+', aviso: `${noComestible} ${piezas}`,
    descripcion: 'Lata de refresco transparente y firme al apretar. Incluye caja.',
    variantes: [
      variante('nice-can-naranja', 'Naranja', null, 0, 'productos/nice-can-naranja.webp', 'productos/nice-can.webp'),
      variante('nice-can-azul', 'Azul', null, 0, 'productos/nice-can-azul.webp', 'productos/nice-can.webp'),
      variante('nice-can-roja', 'Roja', null, 0, 'productos/nice-can-roja.webp', 'productos/nice-can.webp'),
      variante('nice-can-verde', 'Verde', null, 0, 'productos/nice-can-verde.webp', 'productos/nice-can.webp'),
    ],
  },
];

/** Ni precio ni unidades todavía: se muestra, pero no se puede comprar. */
export const porConfirmar = (v: Variante): boolean => v.precio === null && v.existencias < 1;

export const activos = productos.filter((p) => p.activo);

/** Slugs que abarca una categoría: ella misma y sus subcategorías. */
export function abarca(slug: string): string[] {
  return [slug, ...categorias.filter((c) => c.superior === slug).map((c) => c.slug)];
}

export const principales = categorias.filter((c) => !c.superior);
