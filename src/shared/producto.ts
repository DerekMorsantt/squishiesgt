/** Revisa lo que escribe el administrador antes de guardarlo. */
import { principales, tipos } from '@/data/catalogo';

export interface VarianteEditada { id: string; nombre: string; precio: number; precioAntes: number | null; existencias: number; existenciasAntes: number; fotos: string[] }
export interface ProductoEditado {
  nombre: string; descripcion: string; categoria: string; tipos: string[]; edad: string; aviso: string; portada: string; video: string;
  preventa: string; suavidad: number | null; tamano: number | null; costo: number | null;
  destacado: boolean; nuevo: boolean; activo: boolean; estilos: boolean;
  totales: number | null; totalesAntes: number | null;
  variantes: VarianteEditada[];
}

const fotoValida = (f: unknown): f is string => typeof f === 'string' && /^(productos\/[a-z0-9-]+\.webp|fotos\/[0-9a-f-]{36}\.jpg)$/.test(f);
const videoValido = (v: unknown): v is string => typeof v === 'string' && /^(productos\/[a-z0-9-]+|videos\/[0-9a-f-]{36})\.mp4$/.test(v);
const entero = (n: unknown, maximo: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= maximo;

export const aSlug = (t: string) =>
  t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

export function validarProducto(d: Record<string, unknown>): { producto: ProductoEditado } | { mensaje: string } {
  const texto = (k: string, maximo: number) => String(d[k] ?? '').trim().slice(0, maximo);
  const nombre = texto('nombre', 80);
  const mal = (mensaje: string) => ({ mensaje });
  if (!aSlug(nombre)) return mal('Escriba el nombre del producto.');
  const descripcion = texto('descripcion', 600);
  if (!descripcion) return mal('Escriba una descripción.');
  if (!fotoValida(d.portada)) return mal('Agregue la foto principal.');
  if (!principales.some((c) => c.slug === d.categoria)) return mal('Seleccione una categoría.');

  const crudas = Array.isArray(d.variantes) ? (d.variantes as Record<string, unknown>[]) : [];
  if (!crudas.length || crudas.length > 20) return mal('Agregue al menos una presentación.');
  const variantes: VarianteEditada[] = [];
  for (const v of crudas) {
    const color = String(v?.nombre ?? '').trim().slice(0, 40);
    const titulo = color || 'el producto';
    if (crudas.length > 1 && !color) return mal('Escriba el nombre de cada color o estilo.');
    if (!entero(v.precio, 10_000_000) || v.precio < 1) return mal(`Escriba el precio de ${titulo}.`);
    const antes = v.precioAntes ?? null;
    if (antes !== null && (!entero(antes, 10_000_000) || antes <= v.precio)) return mal(`El precio anterior de ${titulo} debe ser mayor que el actual.`);
    if (!entero(v.existencias, 100_000)) return mal(`Escriba las unidades de ${titulo}.`);
    const fotos = Array.isArray(v.fotos) ? v.fotos.filter(fotoValida).slice(0, 8) : [];
    variantes.push({
      id: typeof v.id === 'string' ? v.id : '', nombre: color, precio: v.precio, precioAntes: antes, existencias: v.existencias,
      existenciasAntes: entero(v.existenciasAntes, 100_000) ? v.existenciasAntes : 0, fotos: fotos.length ? fotos : [d.portada],
    });
  }
  if (new Set(variantes.map((v) => aSlug(v.nombre))).size < variantes.length) return mal('Hay dos opciones con el mismo nombre.');
  const compartidas = d.totales !== null && d.totales !== undefined;
  if (compartidas && !entero(d.totales, 100_000)) return mal('Escriba el total de unidades.');

  if (d.costo !== null && d.costo !== undefined && !entero(d.costo, 10_000_000)) return mal('Escriba el costo en quetzales. Por ejemplo: 12.50.');
  const tamano = d.tamano ?? null;
  if (tamano !== null && (!entero(tamano, 3000) || tamano < 5)) return mal('Escriba el tamaño en centímetros. Por ejemplo: 12 o 7.5.');

  return {
    producto: {
      preventa: texto('preventa', 60), costo: entero(d.costo, 10_000_000) ? d.costo : null,
      tamano,
      suavidad: entero(d.suavidad, 4) && d.suavidad >= 1 ? d.suavidad : null,
      nombre, descripcion, categoria: String(d.categoria), portada: d.portada, video: videoValido(d.video) ? d.video : '', edad: texto('edad', 20), aviso: texto('aviso', 300),
      tipos: Array.isArray(d.tipos) ? tipos.map((t) => t.slug).filter((t) => (d.tipos as unknown[]).includes(t)) : [],
      destacado: d.destacado === true, nuevo: d.nuevo === true, activo: d.activo === true, estilos: d.estilos === true && variantes.length > 1,
      totales: compartidas ? (d.totales as number) : null, totalesAntes: entero(d.totalesAntes, 100_000) ? d.totalesAntes : null,
      variantes,
    },
  };
}
