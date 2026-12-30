import { env } from 'cloudflare:workers';
import { cajaSorpresa } from '@/data/catalogo';
import { aSlug, type ProductoEditado } from '@/shared/producto';
import { olvidarProductos } from './fuente';

/** Guarda un producto. `slug` vacío = nuevo. Devuelve su slug, o null si no existe. */
export async function guardarProducto(slug: string, p: ProductoEditado): Promise<string | null> {
  const db = env.DB;
  const existe = (s: string) => db.prepare('SELECT 1 FROM productos WHERE slug = ?').bind(s).first();
  const nuevo = !slug;
  if (nuevo) {
    const base = aSlug(p.nombre);
    slug = base === 'nuevo' ? 'nuevo-producto' : base;
    for (let i = 2; await existe(slug); i++) slug = `${base}-${i}`;
  } else if (!(await existe(slug))) return null;

  const actuales = new Set((await db.prepare('SELECT id FROM variantes WHERE producto = ?').bind(slug).all<{ id: string }>()).results.map((v) => v.id));
  const usados = new Set(actuales);
  const variantes = p.variantes.map((v) => {
    if (actuales.has(v.id)) return { ...v, nueva: false };
    const base = [slug, aSlug(v.nombre)].filter(Boolean).join('-');
    let id = base;
    for (let i = 2; usados.has(id); i++) id = `${base}-${i}`;
    usados.add(id);
    return { ...v, id, nueva: true };
  });
  const quedan = new Set(variantes.map((v) => v.id));
  const comunes = [p.nombre, p.descripcion, p.categoria, JSON.stringify(p.tipos), p.edad, p.aviso, p.portada, p.video, +p.destacado, +p.nuevo, +p.activo];

  // Al dejar de compartir el total, cada color empieza con lo que se escribió.
  const separar = p.totales === null && p.totalesAntes !== null;

  await db.batch([
    nuevo
      ? db.prepare('INSERT INTO productos (nombre, descripcion, categoria, tipos, edad, aviso, portada, video, destacado, nuevo, activo, existencias_totales, slug) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(...comunes, p.totales, slug)
      // Las unidades se guardan como diferencia, para no borrar una venta hecha mientras se editaba.
      : db.prepare(`UPDATE productos SET nombre=?, descripcion=?, categoria=?, tipos=?, edad=?, aviso=?, portada=?, video=?, destacado=?, nuevo=?, activo=?,
          existencias_totales = CASE WHEN ?12 IS NULL THEN NULL WHEN existencias_totales IS NULL OR ?13 IS NULL THEN ?12 ELSE MAX(0, existencias_totales + ?12 - ?13) END WHERE slug = ?14`).bind(...comunes, p.totales, p.totalesAntes, slug),
    ...[...actuales].filter((id) => !quedan.has(id)).map((id) => db.prepare('DELETE FROM variantes WHERE id = ?').bind(id)),
    ...variantes.map((v, orden) => (v.nueva
      ? db.prepare('INSERT INTO variantes (nombre, precio, fotos, orden, existencias, id, producto) VALUES (?,?,?,?,?,?,?)').bind(v.nombre, v.precio, JSON.stringify(v.fotos), orden, v.existencias, v.id, slug)
      : db.prepare('UPDATE variantes SET nombre=?, precio=?, fotos=?, orden=?, existencias = CASE WHEN ? THEN ? ELSE MAX(0, existencias + ? - ?) END WHERE id = ? AND producto = ?').bind(v.nombre, v.precio, JSON.stringify(v.fotos), orden, +separar, v.existencias, v.existencias, v.existenciasAntes, v.id, slug))),
    db.prepare('UPDATE productos SET preventa = ?, suavidad = ?, tamano = ?, costo = ?, estilos = ? WHERE slug = ?').bind(p.preventa, p.suavidad, p.tamano, p.costo, +p.estilos, slug),
    ...variantes.map((v) => db.prepare('UPDATE variantes SET precio_antes = ? WHERE id = ?').bind(v.precioAntes, v.id)),
  ]);
  olvidarProductos();
  return slug;
}

/** Venta hecha fuera de la página, o squishies puestos en una caja sorpresa, que ya se cobró aparte. Devuelve false, sin cambiar nada, si no alcanzan las unidades. */
export async function venderFuera(variante: string, cantidad: number, paraCaja = false): Promise<boolean> {
  // Solo se aplica una de las dos: el total compartido o la cuenta propia del color.
  const r = await env.DB.batch([
    env.DB.prepare(`INSERT INTO ventas_fuera (producto, cantidad, precio, creado)
      SELECT p.slug, ?1, CASE WHEN ?4 THEN 0 ELSE v.precio END, ?3 FROM variantes v JOIN productos p ON p.slug = v.producto WHERE v.id = ?2 AND COALESCE(p.existencias_totales, v.existencias) >= ?1`).bind(cantidad, variante, new Date().toISOString(), +paraCaja),
    env.DB.prepare('UPDATE productos SET existencias_totales = existencias_totales - ?1 WHERE slug = (SELECT producto FROM variantes WHERE id = ?2) AND existencias_totales >= ?1 AND slug <> ?3').bind(cantidad, variante, cajaSorpresa),
    env.DB.prepare('UPDATE variantes SET existencias = existencias - ?1 WHERE id = ?2 AND existencias >= ?1 AND (SELECT existencias_totales FROM productos WHERE slug = variantes.producto) IS NULL').bind(cantidad, variante),
  ]);
  olvidarProductos();
  return r.some((x) => x.meta.changes > 0);
}
