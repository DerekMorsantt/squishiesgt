/**
 * Productos en existencia. Los precios se escriben en quetzales; con `null`
 * se muestra "Precio por confirmar".
 */
import type { Categoria, Producto, Variante } from '@/shared/tipos';

export const categorias: Categoria[] = [
  { slug: 'animales', nombre: 'Animales', descripcion: 'Figuras de animales para apretar y coleccionar' },
  { slug: 'comida', nombre: 'Comida', descripcion: 'Figuras inspiradas en alimentos. No son comestibles.' },
  { slug: 'objetos', nombre: 'Objetos', descripcion: 'Figuras de objetos del hogar en miniatura' },
  { slug: 'otros', nombre: 'Otros', descripcion: 'Cuidado personal y otros detalles para regalar' },
];

/** Filtros por tipo. Cada producto indica los suyos en `tipos`. */
export const tipos = [
  { slug: 'crunch', nombre: 'Crunch' },
  { slug: 'needoh', nombre: 'NeeDoh' },
  { slug: 'espuma', nombre: 'Espuma' },
  { slug: 'cera', nombre: 'Cera' },
  { slug: 'vaselina', nombre: 'Vaselina' },
  { slug: 'taba', nombre: 'Taba Squishy' },
  { slug: 'jumbos', nombre: 'Jumbos' },
];

const variante = (id: string, nombre: string, quetzales: number | null, existencias: number, ...fotos: [string, ...string[]]): Variante =>
  ({ id, nombre, precio: quetzales === null ? null : Math.round(quetzales * 100), existencias, fotos });

const piezas = 'Contiene piezas pequeñas. No apto para menores de 3 años.';
const noComestible = 'Este producto no es comestible.';

/** El cliente elige el monto con una barra, y la tienda escoge los squishies. */
export const cajaSorpresa = 'caja-sorpresa';

export const productos: Producto[] = [
  {
    slug: 'oso-gummy-bear', nombre: 'Oso Gummy Bear', categoria: 'animales', activo: true, tipos: ['needoh'], destacado: true, nuevo: false,
    portada: 'productos/oso-gummy.webp', edad: '3+', aviso: piezas,
    descripcion: 'Oso transparente con figuras de frutas de colores en su interior. Incluye caja.',
    variantes: [
      variante('oso-gummy-bear-rosa', 'Rosa', 25, 2, 'productos/oso-gummy-rosa.webp', 'productos/oso-gummy.webp'),
      variante('oso-gummy-bear-celeste', 'Celeste', 25, 2, 'productos/oso-gummy-celeste.webp', 'productos/oso-gummy.webp'),
      variante('oso-gummy-bear-amarillo', 'Amarillo', 25, 1, 'productos/oso-gummy-amarillo.webp', 'productos/oso-gummy.webp'),
      variante('oso-gummy-bear-morado', 'Morado', 25, 2, 'productos/oso-gummy-morado.webp', 'productos/oso-gummy.webp'),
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

  // Precio y unidades provisionales (Q25 y 12 por producto, repartidas entre sus colores), por indicación de la administración.
  {
    slug: 'platano-jumbo', nombre: 'Plátano Jumbo Squishy', categoria: 'comida', activo: true, tipos: ['jumbos', 'needoh'], destacado: false, nuevo: false,
    portada: 'productos/platano-jumbo.webp', edad: '6+', aviso: noComestible,
    descripcion: 'Plátano transparente de tamaño jumbo con figuras de frutas en su interior. Incluye caja.',
    variantes: [variante('platano-jumbo', '', 25, 12, 'productos/platano-jumbo.webp')],
  },
  {
    slug: 'pierna-de-pollo', nombre: 'Pierna de Pollo Squishy', categoria: 'comida', activo: true, tipos: ['espuma'], destacado: false, nuevo: false,
    portada: 'productos/pierna-de-pollo.webp', edad: '3+', aviso: `${noComestible} ${piezas}`,
    descripcion: 'Pierna de pollo frito con textura crujiente a la vista, suave al apretar y con aroma. Incluye caja.',
    variantes: [variante('pierna-de-pollo', '', 25, 12, 'productos/pierna-de-pollo.webp')],
  },
  {
    slug: 'fresa-squishy', nombre: 'Fresa Squishy', categoria: 'comida', activo: true, tipos: ['needoh'], destacado: false, nuevo: false,
    portada: 'productos/fresa.webp', edad: '', aviso: noComestible,
    descripcion: 'Fresa brillante con hojas verdes, para apretar y soltar.',
    variantes: [variante('fresa-squishy', '', 25, 12, 'productos/fresa.webp')],
  },
  {
    slug: 'mantequilla-jumbo', nombre: 'Mantequilla Jumbo Squishy', categoria: 'comida', activo: true, tipos: ['jumbos', 'espuma'], destacado: false, nuevo: false,
    portada: 'productos/mantequilla-jumbo.webp', edad: '', aviso: noComestible,
    descripcion: 'Barra de mantequilla grande y suave, en presentación de 14 oz.',
    variantes: [variante('mantequilla-jumbo', '', 25, 12, 'productos/mantequilla-jumbo.webp')],
  },
  {
    slug: 'mantequilla-squishy', nombre: 'Mantequilla Squishy', categoria: 'comida', activo: true, tipos: ['espuma'], destacado: false, nuevo: false,
    portada: 'productos/mantequilla.webp', edad: '3+', aviso: `${noComestible} ${piezas}`,
    descripcion: 'Barra de mantequilla pequeña y muy suave, que recupera su forma lentamente.',
    variantes: [variante('mantequilla-squishy', '', 25, 12, 'productos/mantequilla.webp')],
  },
  {
    slug: 'colcha-squishy', nombre: 'Colcha Squishy', categoria: 'objetos', activo: true, tipos: ['espuma'], destacado: false, nuevo: false,
    portada: 'productos/colcha.webp', edad: '3+', aviso: '',
    descripcion: 'Colcha doblada y acolchada, muy suave al tacto. Incluye caja.',
    variantes: [
      variante('colcha-squishy-blanca', 'Blanca', 25, 6, 'productos/colcha-blanca.webp', 'productos/colcha.webp'),
      variante('colcha-squishy-durazno', 'Durazno', 25, 6, 'productos/colcha-durazno.webp', 'productos/colcha.webp'),
    ],
  },
  {
    slug: 'marshmallow-crunchy', nombre: 'Marshmallow Crunchy', categoria: 'comida', activo: true, tipos: ['crunch'], destacado: false, nuevo: false,
    portada: 'productos/marshmallow.webp', edad: '3+', aviso: `${noComestible} ${piezas}`,
    descripcion: 'Malvavisco de rayas que cruje suavemente al apretarlo. Incluye caja.',
    variantes: [
      variante('marshmallow-crunchy-rosado', 'Rosado', 25, 6, 'productos/marshmallow-rosado.webp', 'productos/marshmallow.webp'),
      variante('marshmallow-crunchy-celeste', 'Celeste', 25, 6, 'productos/marshmallow-celeste.webp', 'productos/marshmallow.webp'),
    ],
  },
  {
    slug: 'queso-squishy', nombre: 'Queso Squishy', categoria: 'comida', activo: true, tipos: ['espuma'], destacado: false, nuevo: false,
    portada: 'productos/queso.webp', edad: '3+', aviso: `${noComestible} ${piezas}`,
    descripcion: 'Cubo de queso con agujeros, suave y fácil de apretar. Incluye caja.',
    variantes: [variante('queso-squishy', '', 25, 12, 'productos/queso.webp')],
  },
  {
    slug: 'bola-de-frutas', nombre: 'Bola de Frutas Squishy', categoria: 'comida', activo: true, tipos: ['needoh'], destacado: false, nuevo: false,
    portada: 'productos/bola-de-frutas.webp', edad: '6+', aviso: noComestible,
    descripcion: 'Bola transparente con rodajas de fruta en su interior. Incluye caja.',
    variantes: [
      variante('bola-de-frutas-pitahaya', 'Pitahaya', 25, 3, 'productos/bola-de-frutas-pitahaya.webp', 'productos/bola-de-frutas-pitahaya-2.webp', 'productos/bola-de-frutas.webp'),
      variante('bola-de-frutas-kiwi', 'Kiwi', 25, 3, 'productos/bola-de-frutas-kiwi.webp', 'productos/bola-de-frutas.webp'),
      variante('bola-de-frutas-naranja', 'Naranja', 25, 3, 'productos/bola-de-frutas-naranja.webp', 'productos/bola-de-frutas.webp'),
      variante('bola-de-frutas-fresa', 'Fresa', 25, 3, 'productos/bola-de-frutas-fresa.webp', 'productos/bola-de-frutas.webp'),
      variante('bola-de-frutas-sandia', 'Sandía', 25, 3, 'productos/bola-de-frutas-sandia.webp', 'productos/bola-de-frutas.webp'),
      variante('bola-de-frutas-uva', 'Uva', 25, 3, 'productos/bola-de-frutas-uva.webp', 'productos/bola-de-frutas.webp'),
    ],
  },
  {
    slug: 'frappe-squishy', nombre: 'Frappé Squishy', categoria: 'comida', activo: true, tipos: ['needoh'], destacado: false, nuevo: false,
    portada: 'productos/frappe.webp', edad: '', aviso: noComestible,
    descripcion: 'Vaso de frappé transparente con pajilla, relleno de piezas de colores.',
    variantes: [
      variante('frappe-squishy-naranja', 'Naranja', 25, 3, 'productos/frappe-naranja.webp', 'productos/frappe.webp'),
      variante('frappe-squishy-morado', 'Morado', 25, 3, 'productos/frappe-morado.webp', 'productos/frappe.webp'),
      variante('frappe-squishy-azul', 'Azul', 25, 3, 'productos/frappe-azul.webp', 'productos/frappe.webp'),
      variante('frappe-squishy-rosado', 'Rosado', 25, 3, 'productos/frappe-rosado.webp', 'productos/frappe.webp'),
    ],
  },
  {
    slug: 'perrito-blanco', nombre: 'Perrito Blanco Squishy', categoria: 'animales', activo: true, tipos: ['espuma'], destacado: false, nuevo: false,
    portada: 'productos/perrito-blanco.webp', edad: '6+', aviso: 'No apto para menores de 3 años.',
    descripcion: 'Perrito blanco sentado, con huellas negras en las patas. Incluye caja.',
    variantes: [variante('perrito-blanco', '', 25, 12, 'productos/perrito-blanco.webp')],
  },
  {
    slug: 'mango-squishy', nombre: 'Mango Squishy', categoria: 'comida', activo: true, tipos: ['espuma'], destacado: false, nuevo: false,
    portada: 'productos/mango.webp', edad: '3+', aviso: noComestible,
    descripcion: 'Mango amarillo con hojas verdes, suave y con aroma. Incluye caja.',
    variantes: [variante('mango-squishy', '', 25, 12, 'productos/mango.webp')],
  },
  {
    slug: 'cupcake-squishy', nombre: 'Cupcake Squishy', categoria: 'comida', activo: true, tipos: ['espuma'], destacado: false, nuevo: false,
    portada: 'productos/cupcake.webp', edad: '', aviso: noComestible,
    descripcion: 'Cupcake con crema, suave y de recuperación lenta. Incluye caja.',
    variantes: [
      variante('cupcake-squishy-rosado', 'Rosado', 25, 4, 'productos/cupcake-rosado.webp', 'productos/cupcake.webp'),
      variante('cupcake-squishy-menta', 'Menta', 25, 4, 'productos/cupcake-menta.webp', 'productos/cupcake.webp'),
      variante('cupcake-squishy-naranja', 'Naranja', 25, 4, 'productos/cupcake-naranja.webp', 'productos/cupcake.webp'),
    ],
  },
  {
    slug: 'bun-sorpresa', nombre: 'Bun Sorpresa Arcoíris', categoria: 'animales', activo: true, tipos: ['needoh'], destacado: false, nuevo: false,
    portada: 'productos/bun-sorpresa.webp', edad: '3+', aviso: noComestible,
    descripcion: 'Bun con figura de unicornio en una canasta cerrada. El color es sorpresa: se descubre al abrirla.',
    variantes: [variante('bun-sorpresa', '', 25, 12, 'productos/bun-sorpresa.webp')],
  },
  {
    slug: 'almohada-crunchy', nombre: 'Almohada Crunchy', categoria: 'objetos', activo: true, tipos: ['crunch'], destacado: false, nuevo: false,
    portada: 'productos/almohada.webp', edad: '3+', aviso: '',
    descripcion: 'Almohada en miniatura que cruje suavemente al apretarla. Incluye caja.',
    variantes: [
      variante('almohada-crunchy-blanca', 'Blanca', 25, 6, 'productos/almohada-blanca.webp', 'productos/almohada.webp'),
      variante('almohada-crunchy-azul', 'Azul', 25, 6, 'productos/almohada-azul.webp', 'productos/almohada.webp'),
    ],
  },
  {
    slug: 'pikachu-squishy', nombre: 'Pikachu Squishy', categoria: 'animales', activo: true, tipos: ['espuma'], destacado: false, nuevo: false,
    portada: 'productos/pikachu.webp', edad: '', aviso: '',
    descripcion: 'Figura de Pikachu para apretar, que recupera su forma rápidamente.',
    variantes: [variante('pikachu-squishy', '', 25, 12, 'productos/pikachu.webp', 'productos/pikachu-caja.webp')],
  },
  {
    slug: 'nice-can', nombre: 'NeeDoh Nice Can', categoria: 'comida', activo: true, tipos: ['needoh'], destacado: false, nuevo: false,
    portada: 'productos/nice-can.webp', edad: '3+', aviso: `${noComestible} ${piezas}`,
    descripcion: 'Lata de refresco transparente y firme al apretar. Incluye caja.',
    variantes: [
      variante('nice-can-roja', 'Roja', 25, 3, 'productos/nice-can-roja.webp', 'productos/nice-can.webp'),
      variante('nice-can-verde', 'Verde', 25, 3, 'productos/nice-can-verde.webp', 'productos/nice-can.webp'),
    ],
  },
  {
    slug: 'cocodrilo-squishy', nombre: 'Cocodrilo Squishy', categoria: 'animales', activo: true, tipos: ['crunch'], destacado: false, nuevo: true, tamano: 80,
    portada: 'productos/cocodrilo.webp', edad: '', aviso: '',
    descripcion: 'Cocodrilo verde con pancita amarilla y escamas en relieve, que cruje al apretarlo.',
    variantes: [variante('cocodrilo-squishy', '', 25, 12, 'productos/cocodrilo.webp', 'productos/cocodrilo-lado.webp')],
  },
  {
    slug: 'dinosaurio-squishy', nombre: 'Dinosaurio Squishy', categoria: 'animales', activo: true, tipos: ['crunch'], destacado: false, nuevo: true, tamano: 80,
    portada: 'productos/dinosaurio.webp', edad: '', aviso: '',
    descripcion: 'Dinosaurio sonriente con mejillas sonrojadas y picos rosados, que cruje al apretarlo.',
    variantes: [
      variante('dinosaurio-squishy-turquesa', 'Turquesa', 25, 4, 'productos/dinosaurio-turquesa.webp', 'productos/dinosaurio-turquesa-lado.webp', 'productos/dinosaurio.webp'),
      variante('dinosaurio-squishy-rosado', 'Rosado', 25, 4, 'productos/dinosaurio-rosado.webp', 'productos/dinosaurio.webp'),
      variante('dinosaurio-squishy-amarillo', 'Amarillo', 25, 4, 'productos/dinosaurio-amarillo.webp', 'productos/dinosaurio.webp'),
    ],
  },
  {
    slug: 'queso-vaselina', nombre: 'Queso de Vaselina Squishy', categoria: 'comida', activo: true, tipos: ['vaselina'], destacado: false, nuevo: true,
    portada: 'productos/queso-vaselina.webp', edad: '', aviso: noComestible,
    descripcion: 'Cubo de queso con agujeros, tipo vaselina, para apretar y soltar.',
    variantes: [variante('queso-vaselina', '', 25, 10, 'productos/queso-vaselina.webp')],
  },
  {
    slug: 'kit-slime', nombre: 'Kit para Hacer Slime', categoria: 'otros', activo: true, tipos: [], destacado: false, nuevo: true,
    portada: 'productos/kit-slime.webp', edad: '', aviso: `${noComestible} ${piezas}`,
    descripcion: 'Haz tu propio slime y aprende cómo se hace. Incluye goma, activador, brillantina, paleta e instructivo, para que lo personalices a tu gusto.',
    variantes: [
      variante('kit-slime-verde', 'Verde', 25, 4, 'productos/kit-slime-verde.webp', 'productos/kit-slime.webp'),
      variante('kit-slime-rosado', 'Rosado', 25, 4, 'productos/kit-slime-rosado.webp', 'productos/kit-slime.webp'),
      variante('kit-slime-celeste', 'Celeste y morado', 25, 4, 'productos/kit-slime-celeste.webp', 'productos/kit-slime.webp'),
    ],
  },
  {
    slug: 'kit-pasteles', nombre: 'Kit para Armar Pasteles', categoria: 'otros', activo: true, tipos: [], destacado: false, nuevo: true,
    portada: 'productos/kit-pasteles.webp', edad: '', aviso: `${noComestible} ${piezas}`,
    descripcion: 'Arma tus propios pasteles de juguete con tu creatividad. Incluye slime, foamy moldeable, bandejas, una fresa y tres bolitas tipo chocolate para decorar.',
    variantes: [variante('kit-pasteles', '', 25, 12, 'productos/kit-pasteles.webp', 'productos/kit-pasteles-piezas.webp')],
  },
  {
    slug: 'conejito-squishy', nombre: 'Conejito Squishy', categoria: 'animales', activo: true, tipos: ['needoh'], destacado: false, nuevo: true,
    portada: 'productos/conejito.webp', edad: '', aviso: '',
    descripcion: 'Conejito redondo relleno de brillos, con orejitas transparentes, para apretar y soltar.',
    variantes: [
      variante('conejito-squishy-morado', 'Morado', 25, 4, 'productos/conejito-morado.webp', 'productos/conejito.webp'),
      variante('conejito-squishy-verde', 'Verde', 25, 4, 'productos/conejito-verde.webp', 'productos/conejito.webp'),
      variante('conejito-squishy-amarillo', 'Amarillo', 25, 4, 'productos/conejito-amarillo.webp', 'productos/conejito.webp'),
    ],
  },
  {
    slug: 'bao-squishy', nombre: 'Bao Squishy', categoria: 'comida', activo: true, tipos: ['needoh'], destacado: false, nuevo: true,
    portada: 'productos/bao.webp', edad: '', aviso: noComestible,
    descripcion: 'Panecito bao con carita sonriente, en colores lisos o relleno de brillos dorados o rojos.',
    variantes: [
      variante('bao-squishy-blanco', 'Blanco', 25, 3, 'productos/bao-blanco.webp', 'productos/bao.webp'),
      variante('bao-squishy-amarillo', 'Amarillo', 25, 3, 'productos/bao-amarillo.webp', 'productos/bao.webp'),
      variante('bao-squishy-dorado', 'Dorado brillante', 25, 3, 'productos/bao-dorado.webp', 'productos/bao.webp'),
      variante('bao-squishy-rojo', 'Rojo brillante', 25, 3, 'productos/bao-rojo.webp', 'productos/bao.webp'),
    ],
  },
  {
    slug: 'barra-de-frutas', nombre: 'Barra de Frutas Squishy', categoria: 'comida', activo: true, estilos: true, tipos: ['needoh'], destacado: false, nuevo: true,
    portada: 'productos/barra-frutas.webp', edad: '', aviso: noComestible,
    descripcion: 'Barra translúcida con rodajas de fruta de juguete en su interior, para apretar y soltar.',
    variantes: [
      variante('barra-de-frutas-sandia', 'Sandía', 25, 3, 'productos/barra-frutas-sandia.webp', 'productos/barra-frutas.webp'),
      variante('barra-de-frutas-sandia-turquesa', 'Sandía turquesa', 25, 3, 'productos/barra-frutas-sandia-turquesa.webp', 'productos/barra-frutas.webp'),
      variante('barra-de-frutas-kiwi', 'Kiwi', 25, 3, 'productos/barra-frutas-kiwi.webp', 'productos/barra-frutas.webp'),
      variante('barra-de-frutas-guayaba', 'Guayaba', 25, 3, 'productos/barra-frutas-guayaba.webp', 'productos/barra-frutas.webp'),
    ],
  },
  {
    slug: 'chocolate-oscuro-squishy', nombre: 'Chocolate Oscuro Squishy', categoria: 'comida', activo: true, tipos: ['needoh'], destacado: false, nuevo: true,
    portada: 'productos/chocolate-oscuro.webp', edad: '', aviso: noComestible,
    descripcion: 'Tableta de chocolate oscuro de ocho cuadros, para apretar y soltar. Es un juguete, no contiene chocolate.',
    variantes: [variante('chocolate-oscuro-squishy', '', 25, 12, 'productos/chocolate-oscuro.webp')],
  },
  {
    slug: 'rebanada-de-sandia', nombre: 'Rebanada de Sandía Squishy', categoria: 'comida', activo: true, tipos: ['taba'], destacado: false, nuevo: true,
    portada: 'productos/sandia.webp', edad: '', aviso: noComestible,
    descripcion: 'Rebanada de sandía brillante con semillas en relieve, para apretar y soltar.',
    variantes: [variante('rebanada-de-sandia', '', 25, 12, 'productos/sandia.webp')],
  },
  {
    slug: 'kit-kat-squishy', nombre: 'Kit Kat Chunky Squishy', categoria: 'comida', activo: true, tipos: ['espuma'], destacado: false, nuevo: true,
    portada: 'productos/kit-kat.webp', edad: '', aviso: noComestible,
    descripcion: 'Squishy suave con forma de barra de Kit Kat Chunky. Es un juguete, no contiene chocolate.',
    variantes: [variante('kit-kat-squishy', '', 25, 12, 'productos/kit-kat.webp')],
  },
  {
    slug: 'snickers-squishy', nombre: 'Snickers Squishy', categoria: 'comida', activo: true, tipos: ['espuma'], destacado: false, nuevo: true,
    portada: 'productos/snickers.webp', edad: '', aviso: noComestible,
    descripcion: 'Squishy suave con forma de barra de Snickers. Es un juguete, no contiene chocolate.',
    variantes: [variante('snickers-squishy', '', 25, 12, 'productos/snickers.webp')],
  },
  {
    slug: 'capibara-squishy', nombre: 'Capibara Squishy', categoria: 'animales', activo: true, tipos: ['espuma'], destacado: false, nuevo: true,
    portada: 'productos/capibara.webp', edad: '', aviso: '',
    descripcion: 'Capibara sentado de color café claro, suave para apretar y soltar.',
    variantes: [variante('capibara-squishy', '', 25, 12, 'productos/capibara.webp')],
  },
  {
    slug: 'cerdito-squishy', nombre: 'Cerdito Squishy', categoria: 'animales', activo: true, tipos: ['needoh'], destacado: false, nuevo: true,
    portada: 'productos/cerdito.webp', edad: '', aviso: '',
    descripcion: 'Carita de cerdito con mejillas sonrojadas, suave para apretar y soltar.',
    variantes: [
      variante('cerdito-squishy-rosado', 'Rosado', 25, 6, 'productos/cerdito-rosado.webp', 'productos/cerdito.webp'),
      variante('cerdito-squishy-blanco', 'Blanco', 25, 6, 'productos/cerdito-blanco.webp', 'productos/cerdito.webp'),
    ],
  },
  {
    slug: 'corazon-squishy', nombre: 'Corazón Squishy', categoria: 'objetos', activo: true, tipos: ['needoh'], destacado: false, nuevo: true,
    portada: 'productos/corazon.webp', edad: '', aviso: '',
    descripcion: 'Corazón transparente con diseño impreso al frente, para apretar y soltar.',
    variantes: [
      variante('corazon-squishy-turquesa', 'Turquesa', 25, 4, 'productos/corazon-turquesa.webp', 'productos/corazon.webp'),
      variante('corazon-squishy-morado', 'Morado', 25, 4, 'productos/corazon-morado.webp', 'productos/corazon.webp'),
      variante('corazon-squishy-rosado', 'Rosado', 25, 4, 'productos/corazon-rosado.webp', 'productos/corazon.webp'),
    ],
  },
  {
    slug: 'osito-brillante', nombre: 'Osito Brillante Squishy', categoria: 'animales', activo: true, tipos: ['needoh'], destacado: false, nuevo: true,
    portada: 'productos/osito-brillante.webp', edad: '', aviso: '',
    descripcion: 'Osito transparente lleno de brillos de colores, para apretar y soltar.',
    variantes: [
      variante('osito-brillante-morado', 'Morado', 25, 3, 'productos/osito-brillante-morado.webp', 'productos/osito-brillante.webp'),
      variante('osito-brillante-celeste', 'Celeste', 25, 3, 'productos/osito-brillante-celeste.webp', 'productos/osito-brillante.webp'),
      variante('osito-brillante-rosado', 'Rosado', 25, 3, 'productos/osito-brillante-rosado.webp', 'productos/osito-brillante.webp'),
      variante('osito-brillante-amarillo', 'Amarillo', 25, 3, 'productos/osito-brillante-amarillo.webp', 'productos/osito-brillante.webp'),
    ],
  },
  {
    slug: 'medusa-squishy', nombre: 'Medusa Squishy', categoria: 'animales', activo: true, tipos: ['needoh'], destacado: false, nuevo: true,
    portada: 'productos/medusa.webp', edad: '', aviso: '',
    descripcion: 'Medusa transparente con corazones brillantes en su interior y tentáculos flexibles.',
    variantes: [
      variante('medusa-squishy-morada', 'Morada', 25, 3, 'productos/medusa-morada.webp', 'productos/medusa.webp'),
      variante('medusa-squishy-verde', 'Verde', 25, 3, 'productos/medusa-verde.webp', 'productos/medusa.webp'),
      variante('medusa-squishy-rosada', 'Rosada', 25, 3, 'productos/medusa-rosada.webp', 'productos/medusa.webp'),
      variante('medusa-squishy-naranja', 'Naranja', 25, 3, 'productos/medusa-naranja.webp', 'productos/medusa.webp'),
    ],
  },
  {
    slug: 'gatito-squishy', nombre: 'Gatito Squishy', categoria: 'animales', activo: true, tipos: ['needoh'], destacado: false, nuevo: true,
    portada: 'productos/gatito.webp', edad: '', aviso: '',
    descripcion: 'Gatito redondo y translúcido, con carita sonriente, para apretar y soltar.',
    variantes: [
      variante('gatito-squishy-amarillo', 'Amarillo', 25, 4, 'productos/gatito-amarillo.webp', 'productos/gatito.webp'),
      variante('gatito-squishy-rosado', 'Rosado', 25, 4, 'productos/gatito-rosado.webp', 'productos/gatito.webp'),
      variante('gatito-squishy-morado', 'Morado', 25, 4, 'productos/gatito-morado.webp', 'productos/gatito.webp'),
      variante('gatito-squishy-turquesa', 'Turquesa', 25, 4, 'productos/gatito-turquesa.webp', 'productos/gatito.webp'),
    ],
  },
  {
    slug: 'set-kathy-kelly', nombre: 'Set de Crema y Labios Kathy Kelly', categoria: 'otros', activo: true, estilos: true, tipos: [], destacado: false, nuevo: true,
    portada: 'productos/set-kathy-kelly.webp', edad: '', aviso: 'Solo para uso externo.',
    descripcion: 'Crema para manos con aroma y dos bálsamos para labios, en caja lista para regalar. Elige Snoopy o Hello Kitty.',
    variantes: [
      variante('set-kathy-kelly', 'Snoopy', 25, 12, 'productos/set-snoopy.webp', 'productos/set-kathy-kelly.webp'),
      variante('set-kathy-kelly-hello-kitty', 'Hello Kitty', 25, 12, 'productos/set-hello-kitty.webp', 'productos/set-kathy-kelly.webp'),
    ],
  },
  // Sin límite: el servidor no descuenta cajas. El número solo indica que hay; con 0 se deja de vender.
  {
    slug: cajaSorpresa, nombre: 'Caja Sorpresa', categoria: 'objetos', activo: true, tipos: [], existenciasTotales: 1000, destacado: false, nuevo: false,
    portada: 'productos/caja-sorpresa.webp', edad: '', aviso: 'Puede contener piezas pequeñas. No apto para menores de 3 años.',
    descripcion: 'Una caja con squishies secretos. Tú eliges el monto y descubres qué te tocó cuando la abras.',
    variantes: [
      variante('caja-sorpresa-50', 'Q50', 50, 1000, 'productos/caja-sorpresa.webp'),
      variante('caja-sorpresa-100', 'Q100', 100, 1000, 'productos/caja-sorpresa.webp'),
      variante('caja-sorpresa-150', 'Q150', 150, 1000, 'productos/caja-sorpresa.webp'),
      variante('caja-sorpresa-200', 'Q200', 200, 1000, 'productos/caja-sorpresa.webp'),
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
