/** Productos del sitio fijo. Con servidor, esto lo reemplaza src/servidor/fuente.ts. */
import type { Producto } from '@/shared/tipos';
import { activos } from './catalogo';

export const productosActivos = async (): Promise<Producto[]> => activos;
