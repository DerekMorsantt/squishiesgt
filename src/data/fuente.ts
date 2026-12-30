/** Productos del sitio fijo. Con servidor, esto lo reemplaza src/servidor/fuente.ts. */
import type { Foto } from '@/shared/cuenta';
import type { Opinion, Producto } from '@/shared/tipos';
import { ordenarVendidos } from '@/shared/vendidos';
import { activos } from './catalogo';

/** Las cuentas y las notificaciones necesitan servidor. */
export const club = (): { cuentas: boolean; llave: string | null } => ({ cuentas: false, llave: null });

/** Foto de perfil de quien visita, si inició sesión. */
export const fotoDe = async (_cookies: unknown): Promise<Foto | null> => null;

export const productosActivos = async (_maximo?: number): Promise<Producto[]> => activos;

/** El sitio fijo no conoce las ventas: usa los elegidos en el catálogo. */
export const masVendidos = async (limite: number, productos: Producto[]): Promise<Producto[]> => ordenarVendidos(productos, new Map(), limite);

/** Las opiniones se guardan en el servidor; el sitio fijo las recibe por WhatsApp. */
export const opinionesDe = async (_slug: string): Promise<Opinion[]> => [];
