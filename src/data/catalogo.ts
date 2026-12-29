/**
 * Catálogo de EJEMPLO: nombres, precios y existencias inventados para
 * mostrar cómo funciona la tienda. Se reemplaza por los productos reales.
 */
import type { Arte, Categoria, Figura, Producto, Tamano, Variante } from '@/shared/tipos';

export const categorias: Categoria[] = [
  { slug: 'animales', nombre: 'Animales', descripcion: 'Gatos, osos y otros animales' },
  { slug: 'mascotas', nombre: 'Mascotas', superior: 'animales' },
  { slug: 'agua-y-bosque', nombre: 'Agua y bosque', superior: 'animales' },
  { slug: 'comida', nombre: 'Comida', descripcion: 'Frutas, panes y postres' },
  { slug: 'frutas', nombre: 'Frutas', superior: 'comida' },
  { slug: 'panaderia', nombre: 'Panadería', superior: 'comida' },
  { slug: 'fantasia', nombre: 'Fantasía', descripcion: 'Nubes, estrellas y seres mágicos' },
  { slug: 'cielo', nombre: 'Cielo', superior: 'fantasia' },
  { slug: 'magicos', nombre: 'Mágicos', superior: 'fantasia' },
];

const tonos = {
  lila: ['#d9a6fb', '#b978ea'], rosa: ['#ff8fd0', '#f05fb0'], celeste: ['#6fe0ff', '#25b9e6'],
  amarillo: ['#ffe34d', '#f5b91c'], verde: ['#b4f23a', '#7fcf12'], blanco: ['#ffffff', '#dccdf0'],
  gris: ['#cfcbe0', '#a5a0c4'], naranja: ['#ffb765', '#f28b2c'], cafe: ['#d79a63', '#b27238'],
  rojo: ['#ff5a4f', '#d92a20'], bosque: ['#5fbf4a', '#3c9430'], trigo: ['#eeb565', '#cf8a35'],
} as const;

type Opcion = [nombre: string, tono: keyof typeof tonos, precio: number, existencias: number];

function producto(
  slug: string, nombre: string, categoria: string, tamano: Tamano, figura: Figura,
  descripcion: string, opciones: [Opcion, ...Opcion[]], marcas: { destacado?: boolean; nuevo?: boolean } = {},
): Producto {
  const crear = ([variante, tono, precio, existencias]: Opcion): Variante => {
    const [base, sombra] = tonos[tono];
    const arte: Arte = { figura, base, sombra };
    return { id: `${slug}-${tono}`, nombre: variante, precio: precio * 100, existencias, arte };
  };
  const [primera, ...resto] = opciones;
  return {
    slug, nombre, categoria, tamano, descripcion, activo: true,
    destacado: marcas.destacado ?? false, nuevo: marcas.nuevo ?? false,
    variantes: [crear(primera), ...resto.map(crear)],
  };
}

export const productos: Producto[] = [
  producto('nube-mimosa', 'Nube Mimosa', 'cielo', 'Grande', 'nube',
    'Una nube grande y suave, inspirada en nuestro logotipo.',
    [['Lila', 'lila', 85, 12], ['Rosa', 'rosa', 85, 6], ['Celeste', 'celeste', 85, 2]], { destacado: true }),
  producto('gato-mochi', 'Gato Mochi', 'mascotas', 'Mini', 'gato',
    'Un gato pequeño que cabe en la palma de la mano.',
    [['Blanco', 'blanco', 35, 20], ['Gris', 'gris', 35, 14], ['Naranja', 'naranja', 35, 0]], { destacado: true, nuevo: true }),
  producto('fresa-dulce', 'Fresa Dulce', 'frutas', 'Mediano', 'fresa',
    'Una fresa redonda, con semillas y hojas verdes.',
    [['', 'rojo', 55, 9]], { destacado: true }),
  producto('rana-saltarina', 'Rana Saltarina', 'agua-y-bosque', 'Mediano', 'rana',
    'Una rana de ojos grandes y expresión sonriente.',
    [['', 'verde', 60, 8]], { destacado: true, nuevo: true }),
  producto('dona-glaseada', 'Dona Glaseada', 'panaderia', 'Mediano', 'dona',
    'Una dona con glaseado y chispas de colores.',
    [['Rosa', 'rosa', 50, 15], ['Celeste', 'celeste', 50, 3], ['Lila', 'lila', 50, 7]], { destacado: true }),
  producto('oso-caramelo', 'Oso Caramelo', 'mascotas', 'Grande', 'oso',
    'Un oso redondo, ideal para el escritorio.',
    [['Caramelo', 'cafe', 90, 5], ['Rosa', 'rosa', 90, 4]], { destacado: true }),
  producto('estrella-brillo', 'Estrella Brillo', 'cielo', 'Mediano', 'estrella',
    'Una estrella de cinco puntas que recupera su forma.',
    [['Amarilla', 'amarillo', 50, 11], ['Lila', 'lila', 50, 9]], { nuevo: true }),
  producto('aguacate-feliz', 'Aguacate Feliz', 'frutas', 'Mediano', 'aguacate',
    'Un aguacate sonriente con semilla al centro.',
    [['', 'bosque', 55, 3]], { destacado: true }),
  producto('pulpo-abrazos', 'Pulpo Abrazos', 'agua-y-bosque', 'Mediano', 'pulpo',
    'Un pulpo redondo de tentáculos cortos.',
    [['Rosa', 'rosa', 65, 6], ['Celeste', 'celeste', 65, 6]], { destacado: true }),
  producto('pan-tostado', 'Pan Tostado', 'panaderia', 'Mini', 'pan',
    'Una rebanada de pan tostado de tamaño pequeño.',
    [['', 'trigo', 35, 18]], { nuevo: true }),
  producto('fantasma-bu', 'Fantasma Bu', 'magicos', 'Mini', 'fantasma',
    'Un fantasma pequeño de expresión amable.',
    [['Blanco', 'blanco', 40, 0]]),
  producto('hongo-magico', 'Hongo Mágico', 'magicos', 'Mediano', 'hongo',
    'Un hongo con sombrero de lunares.',
    [['Rojo', 'rojo', 60, 7], ['Lila', 'lila', 60, 5]]),
];

export const activos = productos.filter((p) => p.activo);

/** Slugs que abarca una categoría: ella misma y sus subcategorías. */
export function abarca(slug: string): string[] {
  return [slug, ...categorias.filter((c) => c.superior === slug).map((c) => c.slug)];
}

export const principales = categorias.filter((c) => !c.superior);
export const buscarCategoria = (slug: string) => categorias.find((c) => c.slug === slug);
