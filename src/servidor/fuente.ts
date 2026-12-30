import type { AstroCookies } from 'astro';
import { env } from 'cloudflare:workers';
import { puntosNecesarios } from '@/shared/puntos';
import type { Opinion, Producto, Variante } from '@/shared/tipos';
import { ordenarVendidos } from '@/shared/vendidos';
import { correoActivo } from './correo';
import { fotoCuenta } from './cuentas';
import { llavePublica } from './novedades';

/** Qué puede ofrecer la tienda: cuentas por correo y notificaciones del navegador. */
export const club = () => ({ cuentas: correoActivo(), llave: llavePublica() });

/** Foto de perfil de quien visita, si inició sesión. Si falla, la página se muestra igual. */
export const fotoDe = (cookies: AstroCookies) => fotoCuenta(cookies).catch((e) => { console.error('No se pudo leer la foto de perfil', e); return null; });

interface FilaProducto {
  slug: string; nombre: string; descripcion: string; categoria: string; tipos: string; edad: string; aviso: string;
  portada: string; video: string; destacado: number; nuevo: number; activo: number; estilos: number; preventa: string; suavidad: number | null; tamano: number | null; existencias_totales: number | null;
}
interface FilaVariante { id: string; producto: string; nombre: string; precio: number | null; precio_antes: number | null; existencias: number; fotos: string }

export async function todosLosProductos(): Promise<Producto[]> {
  const [p, v] = await env.DB.batch([
    env.DB.prepare('SELECT * FROM productos ORDER BY creado DESC, rowid'),
    env.DB.prepare('SELECT * FROM variantes ORDER BY producto, orden'),
  ]);
  const porProducto = Map.groupBy((v?.results ?? []) as FilaVariante[], (x) => x.producto);
  return ((p?.results ?? []) as FilaProducto[]).flatMap((f) => {
    const totales = f.existencias_totales;
    const variantes = (porProducto.get(f.slug) ?? []).map((x): Variante => ({
      id: x.id, nombre: x.nombre, precio: x.precio, existencias: totales ?? x.existencias, fotos: JSON.parse(x.fotos),
      ...(x.precio_antes ? { precioAntes: x.precio_antes } : {}),
    }));
    const [primera, ...resto] = variantes;
    if (!primera) return [];
    return [{
      slug: f.slug, nombre: f.nombre, descripcion: f.descripcion, categoria: f.categoria, tipos: JSON.parse(f.tipos),
      edad: f.edad, aviso: f.aviso, portada: f.portada, destacado: !!f.destacado, nuevo: !!f.nuevo, activo: !!f.activo,
      ...(f.estilos ? { estilos: true } : {}),
      ...(totales === null ? {} : { existenciasTotales: totales }),
      ...(f.preventa ? { preventa: f.preventa } : {}), ...(f.suavidad ? { suavidad: f.suavidad } : {}), ...(f.tamano ? { tamano: f.tamano } : {}),
      ...(f.video ? { video: f.video } : {}),
      variantes: [primera, ...resto] as [Variante, ...Variante[]],
    }];
  });
}

const activosDe = (todos: Producto[]) => todos.filter((p) => p.activo);
/** Lo que hay en este momento: para registrar pedidos y para el panel. */
export const productosAlDia = async () => activosDe(await todosLosProductos());

/**
 * Las páginas comparten la lista unos segundos. Sin esto, cada visita volvía a leer toda la base
 * y un robot podía agotar la cuota del día. Se guarda el resultado, nunca la consulta en curso.
 */
const SEGUNDO = 1000;
let guardados: { lista: Producto[]; leidos: number } | undefined;
let ventas: { mapa: Map<string, number>; leidas: number } | undefined;
export async function productosActivos(maximo = 15 * SEGUNDO): Promise<Producto[]> {
  if (!guardados || Date.now() - guardados.leidos >= maximo) guardados = { leidos: Date.now(), lista: await productosAlDia() };
  return guardados.lista;
}
/** Se llama al cambiar un producto o sus unidades. */
export const olvidarProductos = (): void => { guardados = ventas = undefined; };

export async function masVendidos(limite: number, productos: Producto[]): Promise<Producto[]> {
  if (ventas && Date.now() - ventas.leidas < 300 * SEGUNDO) return ordenarVendidos(productos, ventas.mapa, limite);
  const leidas = Date.now();
  const { results } = await env.DB.prepare(`SELECT v.producto, SUM(json_extract(l.value, '$.cantidad')) AS unidades
      FROM pedidos p, json_each(p.lineas) l JOIN variantes v ON v.id = json_extract(l.value, '$.id')
      WHERE p.estado NOT IN ('cancelado', 'devuelto') GROUP BY v.producto`).all<{ producto: string; unidades: number }>();
  ventas = { leidas, mapa: new Map(results.map((x) => [x.producto, x.unidades])) };
  return ordenarVendidos(productos, ventas.mapa, limite);
}

/** Todo el catálogo con lo que cuesta en puntos, de menor a mayor. */
export const premios = async (): Promise<{ producto: Producto; cuesta: number; agotado: boolean }[]> => (await productosActivos()).flatMap((producto) => {
  const conPrecio = producto.variantes.filter((v) => v.precio);
  const quedan = conPrecio.filter((v) => v.existencias > 0);
  const precios = (quedan.length ? quedan : conPrecio).map((v) => v.precio!);
  return precios.length ? [{ producto, cuesta: puntosNecesarios(Math.min(...precios)), agotado: !quedan.length }] : [];
}).sort((a, b) => a.cuesta - b.cuesta);

export const opinionesDe = async (slug: string): Promise<Opinion[]> =>
  (await env.DB.prepare('SELECT nombre, estrellas, texto, foto FROM opiniones WHERE producto = ? AND publicada = 1 ORDER BY creado DESC LIMIT 50').bind(slug).all<Opinion>()).results;
