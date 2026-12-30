import type { AstroCookies } from 'astro';
import { env } from 'cloudflare:workers';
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

export const productosActivos = async () => (await todosLosProductos()).filter((p) => p.activo);

export async function masVendidos(limite: number, productos: Producto[]): Promise<Producto[]> {
  const ventas = await env.DB.prepare(`SELECT v.producto, SUM(json_extract(l.value, '$.cantidad')) AS unidades
      FROM pedidos p, json_each(p.lineas) l JOIN variantes v ON v.id = json_extract(l.value, '$.id')
      WHERE p.estado NOT IN ('cancelado', 'devuelto') GROUP BY v.producto`).all<{ producto: string; unidades: number }>();
  return ordenarVendidos(productos, new Map(ventas.results.map((x) => [x.producto, x.unidades])), limite);
}

export const opinionesDe = async (slug: string): Promise<Opinion[]> =>
  (await env.DB.prepare('SELECT nombre, estrellas, texto, foto FROM opiniones WHERE producto = ? AND publicada = 1 ORDER BY creado DESC LIMIT 50').bind(slug).all<Opinion>()).results;
