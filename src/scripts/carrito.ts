import type { Articulo, Linea } from '@/shared/tipos';
import { limpiarLineas } from '@/shared/reglas';
import { ruta } from '@/shared/ruta';

/** Solo guarda qué producto y cuántos. Los precios salen siempre del catálogo. */
const CLAVE = 'squishiesgt:carrito';
let memoria: Linea[] = [];

export function leer(): Linea[] {
  try {
    const datos: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    return Array.isArray(datos) ? limpiarLineas(datos.filter((x) => x && typeof x === 'object') as Linea[]) : [];
  } catch {
    return memoria;
  }
}

export function guardar(lineas: Linea[]): void {
  memoria = limpiarLineas(lineas);
  try { localStorage.setItem(CLAVE, JSON.stringify(memoria)); } catch { /* navegación privada */ }
  window.dispatchEvent(new Event('carrito'));
}

export const agregar = (id: string, cantidad = 1) => guardar([...leer(), { id, cantidad }]);
export const quitar = (id: string) => guardar(leer().filter((l) => l.id !== id));
export const fijar = (id: string, cantidad: number) =>
  guardar(leer().map((l) => (l.id === id ? { id, cantidad } : l)));

let pendiente: Promise<Map<string, Articulo>> | undefined;

/** `nuevo` vuelve a pedir precios y existencias. */
export function catalogo(nuevo = false): Promise<Map<string, Articulo>> {
  if (nuevo) pendiente = undefined;
  pendiente ??= fetch(ruta(`/catalogo.json${nuevo ? '?nuevo' : ''}`))
    .then((r) => { if (!r.ok) throw new Error('catálogo'); return r.json() as Promise<Articulo[]>; })
    .then((lista) => new Map(lista.map((a) => [a.id, a])))
    .catch((e: unknown) => { pendiente = undefined; throw e; });
  return pendiente;
}
