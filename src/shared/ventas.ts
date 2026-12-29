export interface Venta { producto: string; cantidad: number; precio: number | null }
export interface FilaVenta { producto: string; unidades: number; vendido: number; ganancia: number | null }

/** Junta las ventas por producto. Sin costo registrado no se calcula la ganancia. */
export function resumirVentas(ventas: Venta[], costos: Map<string, number | null>): { filas: FilaVenta[]; unidades: number; vendido: number; ganancia: number; sinCosto: number } {
  const suma = new Map<string, FilaVenta>();
  for (const v of ventas) {
    const f = suma.get(v.producto) ?? { producto: v.producto, unidades: 0, vendido: 0, ganancia: null };
    f.unidades += v.cantidad;
    f.vendido += v.cantidad * (v.precio ?? 0);
    suma.set(v.producto, f);
  }
  const filas = [...suma.values()].map((f) => {
    f.vendido = Math.round(f.vendido);
    const costo = costos.get(f.producto) ?? null;
    return { ...f, ganancia: costo === null ? null : f.vendido - costo * f.unidades };
  }).sort((a, b) => b.unidades - a.unidades || b.vendido - a.vendido);
  const total = (k: 'unidades' | 'vendido' | 'ganancia') => filas.reduce((t, f) => t + (f[k] ?? 0), 0);
  return { filas, unidades: total('unidades'), vendido: total('vendido'), ganancia: total('ganancia'), sinCosto: filas.filter((f) => f.ganancia === null).length };
}
