/** Productos del sitio fijo. Con servidor, esto lo reemplaza src/servidor/fuente.ts. */
import type { Producto } from '@/shared/tipos';
import { ordenarVendidos } from '@/shared/vendidos';
import { activos } from './catalogo';

export const productosActivos = async (): Promise<Producto[]> => activos;

/** El sitio fijo no conoce las ventas: usa los elegidos en el catálogo. */
export const masVendidos = async (limite: number): Promise<Producto[]> => ordenarVendidos(activos, new Map(), limite);
