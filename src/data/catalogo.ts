/**
 * Catálogo de EJEMPLO: nombres, precios y existencias inventados para
 * mostrar cómo funciona la tienda. Se reemplaza por los productos reales.
 */
import type { Arte, Categoria, Figura, Producto, Tamano, Variante } from '@/shared/tipos';

export const categorias: Categoria[] = [
  { slug: 'animalitos', nombre: 'Animalitos', descripcion: 'Gatitos, ositos y compañía' },
  { slug: 'mascotas', nombre: 'Mascotas', superior: 'animalitos' },
  { slug: 'agua-y-bosque', nombre: 'Agua y bosque', superior: 'animalitos' },
  { slug: 'comidita', nombre: 'Comidita', descripcion: 'Se antoja, pero no se come' },
  { slug: 'frutas', nombre: 'Frutas', superior: 'comidita' },
  { slug: 'panaderia', nombre: 'Panadería', superior: 'comidita' },
  { slug: 'fantasia', nombre: 'Fantasía', descripcion: 'Nubes, estrellas y magia' },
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
    'La nube de la casa. Gordita, suave y siempre de buen humor.',
    [['Lila', 'lila', 85, 12], ['Rosa', 'rosa', 85, 6], ['Celeste', 'celeste', 85, 2]], { destacado: true }),
  producto('gatito-mochi', 'Gatito Mochi', 'mascotas', 'Mini', 'gato',
    'Cabe en la palma de la mano y no bota pelo.',
    [['Blanco', 'blanco', 35, 20], ['Gris', 'gris', 35, 14], ['Naranja', 'naranja', 35, 0]], { destacado: true, nuevo: true }),
  producto('fresita-dulce', 'Fresita Dulce', 'frutas', 'Mediano', 'fresa',
    'Una fresa rechoncha con semillitas y hojas bien verdes.',
    [['', 'rojo', 55, 9]], { destacado: true }),
  producto('ranita-saltona', 'Ranita Saltona', 'agua-y-bosque', 'Mediano', 'rana',
    'Ojos grandes, sonrisa grande. No salta, pero se aplasta.',
    [['', 'verde', 60, 8]], { destacado: true, nuevo: true }),
  producto('dona-glaseada', 'Dona Glaseada', 'panaderia', 'Mediano', 'dona',
    'Con glaseado y chispas que nunca se caen.',
    [['Rosa', 'rosa', 50, 15], ['Celeste', 'celeste', 50, 3], ['Lila', 'lila', 50, 7]], { destacado: true }),
  producto('osito-caramelo', 'Osito Caramelo', 'mascotas', 'Grande', 'oso',
    'Un osito redondo para tener en el escritorio y apretar en cada reunión.',
    [['Caramelo', 'cafe', 90, 5], ['Rosa', 'rosa', 90, 4]], { destacado: true }),
  producto('estrella-brillo', 'Estrella Brillo', 'cielo', 'Mediano', 'estrella',
    'Cinco puntas infladas que vuelven a su lugar.',
    [['Amarilla', 'amarillo', 50, 11], ['Lila', 'lila', 50, 9]], { nuevo: true }),
  producto('aguacate-feliz', 'Aguacate Feliz', 'frutas', 'Mediano', 'aguacate',
    'Siempre está en su punto.',
    [['', 'bosque', 55, 3]], { destacado: true }),
  producto('pulpo-abrazos', 'Pulpo Abrazos', 'agua-y-bosque', 'Mediano', 'pulpo',
    'Muchos bracitos, todos apretables.',
    [['Rosa', 'rosa', 65, 6], ['Celeste', 'celeste', 65, 6]], { destacado: true }),
  producto('pancito-tostado', 'Pancito Tostado', 'panaderia', 'Mini', 'pan',
    'Recién salido del horno, sin migas.',
    [['', 'trigo', 35, 18]], { nuevo: true }),
  producto('fantasmita-bu', 'Fantasmita Bu', 'magicos', 'Mini', 'fantasma',
    'Asusta poco y se deja apretar mucho.',
    [['Blanco', 'blanco', 40, 0]]),
  producto('honguito-magico', 'Honguito Mágico', 'magicos', 'Mediano', 'hongo',
    'Sombrero con lunares y cuerpo de malvavisco.',
    [['Rojo', 'rojo', 60, 7], ['Lila', 'lila', 60, 5]]),
];

export const activos = productos.filter((p) => p.activo);

/** Slugs que abarca una categoría: ella misma y sus subcategorías. */
export function abarca(slug: string): string[] {
  return [slug, ...categorias.filter((c) => c.superior === slug).map((c) => c.slug)];
}

export const principales = categorias.filter((c) => !c.superior);
export const buscarCategoria = (slug: string) => categorias.find((c) => c.slug === slug);
