/** Escribe en pantalla el SQL de los productos del catálogo: node scripts/sql-productos.mjs slug1 slug2 … */
import { productos } from '../src/data/catalogo.ts';

const t = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'string' ? `'${v.replaceAll("'", "''")}'` : Number(v));
const pedidos = process.argv.slice(2);
const lista = productos.filter((p) => pedidos.includes(p.slug));
if (!lista.length) throw new Error('Indique al menos un slug del catálogo.');
const fila = (...v) => `(${v.map(t).join(', ')})`;
console.log(`INSERT INTO productos (slug, nombre, descripcion, categoria, tipos, edad, aviso, portada, destacado, nuevo, existencias_totales) VALUES
${lista.map((p) => fila(p.slug, p.nombre, p.descripcion, p.categoria, JSON.stringify(p.tipos), p.edad, p.aviso, p.portada, p.destacado, p.nuevo, p.existenciasTotales)).join(',\n')};

INSERT INTO variantes (id, producto, nombre, precio, existencias, fotos, orden) VALUES
${lista.flatMap((p) => p.variantes.map((v, i) => fila(v.id, p.slug, v.nombre, v.precio, v.existencias, JSON.stringify(v.fotos), i))).join(',\n')};`);
