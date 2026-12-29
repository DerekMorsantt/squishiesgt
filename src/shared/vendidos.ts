import type { Producto } from './tipos';

/**
 * «Los más vendidos»: primero los que tienen más unidades vendidas en la página;
 * los espacios restantes, con los elegidos por la administración. Sin agotados.
 */
export function ordenarVendidos(productos: Producto[], ventas: Map<string, number>, limite: number): Producto[] {
  const unidades = (p: Producto) => ventas.get(p.slug) ?? 0;
  return productos
    .filter((p) => (unidades(p) > 0 || p.destacado) && p.variantes.some((v) => v.existencias > 0))
    .sort((a, b) => unidades(b) - unidades(a) || Number(b.destacado) - Number(a.destacado))
    .slice(0, limite);
}
