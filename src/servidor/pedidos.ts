import { env } from 'cloudflare:workers';
import { aArticulos } from '@/data/articulos';
import { cajaSorpresa } from '@/data/catalogo';
import { cambiosPermitidos } from '@/shared/estados';
import { aceptaContraEntrega, cotizar, entregaPara, envioAparte, limpiarLineas, nombreEstado, validarDatos } from '@/shared/reglas';
import { puntos, puntosGanados, puntosNecesarios } from '@/shared/puntos';
import { nuevaReferencia } from '@/shared/referencia';
import type { DatosEntrega, EstadoPedido, Linea, LineaPedido, MetodoPago, Pedido } from '@/shared/tipos';
import { olvidarProductos, productosAlDia } from './fuente';

interface Fila {
  referencia: string; clave: string; creado: string; estado: EstadoPedido; entrega: Pedido['entrega']; metodo: MetodoPago;
  datos: string; lineas: string; subtotal: number; descuento: number; recargo: number; canje: number; cuenta: string | null; recomienda: string | null; envio: number | null; guia: string;
}

function aPedido(f: Fila): Pedido {
  const lineas = JSON.parse(f.lineas) as LineaPedido[];
  return {
    referencia: f.referencia, claveUnica: f.clave, creado: f.creado, estado: f.estado, entrega: f.entrega, metodo: f.metodo,
    datos: JSON.parse(f.datos), lineas, subtotal: f.subtotal, descuento: f.descuento, canje: f.canje, recargo: f.recargo, envio: f.envio, total: f.subtotal - f.descuento - f.canje + f.recargo + (f.envio ?? 0),
    porConfirmar: f.envio === null || lineas.some((l) => l.precio === null),
    ...(f.guia ? { guia: f.guia } : {}),
  };
}

const fila = (ref: string) => env.DB.prepare('SELECT * FROM pedidos WHERE referencia = ?').bind(ref).first<Fila>();
export const pedido = async (ref: string) => { const f = await fila(ref); return f && aPedido(f); };
/** Para clientes: además de la referencia hace falta la clave secreta del pedido. */
export const pedidoConClave = async (ref: string, clave: string | null) => {
  const p = await pedido(ref);
  return p && clave && p.claveUnica === clave ? p : null;
};
export const listaPedidos = async (limite = 200) =>
  (await env.DB.prepare('SELECT * FROM pedidos ORDER BY creado DESC LIMIT ?').bind(limite).all<Fila>()).results.map(aPedido);
/** Pedidos de una cuenta, más los que abre cada clave secreta. */
export async function pedidosDe(cuenta: string | null, llaves: unknown): Promise<Pedido[]> {
  const claves = new Map((Array.isArray(llaves) ? llaves.slice(0, 50) : []).flatMap((l: { ref?: unknown; clave?: unknown } | null) =>
    (typeof l?.ref === 'string' && typeof l.clave === 'string' ? [[l.ref, l.clave] as const] : [])));
  if (!cuenta && !claves.size) return [];
  const { results } = await env.DB.prepare('SELECT * FROM pedidos WHERE cuenta = ?1 OR referencia IN (SELECT value FROM json_each(?2)) ORDER BY creado DESC LIMIT 100')
    .bind(cuenta, JSON.stringify([...claves.keys()])).all<Fila>();
  return results.filter((f) => (cuenta && f.cuenta === cuenta) || claves.get(f.referencia) === f.clave).map(aPedido);
}
export const historialDe = async (ref: string) =>
  (await env.DB.prepare('SELECT fecha, cambio, quien FROM historial WHERE referencia = ? ORDER BY id DESC').bind(ref).all<{ fecha: string; cambio: string; quien: string }>()).results;

export type Resultado = { ok: true; pedido: Pedido; nuevo?: boolean } | { ok: false; mensaje: string; estado: number };
const no = (mensaje: string, estado = 400): Resultado => ({ ok: false, mensaje, estado });

const TELEFONO = "json_extract(datos, '$.telefono')";

/**
 * Cuenta que recomendó la tienda a quien compra, o null. Solo vale en la primera compra
 * del amigo y nunca para uno mismo: ni su cuenta, ni su correo, ni un teléfono que ya usó.
 */
async function quienRecomienda(codigo: unknown, d: DatosEntrega, cuenta: string | null): Promise<string | null> {
  if (typeof codigo !== 'string' || !/^[0-9a-f]{10}$/.test(codigo)) return null;
  return env.DB.prepare(`SELECT id FROM cuentas c WHERE invitacion = ?1 AND id IS NOT ?2 AND correo <> ?4
    AND NOT EXISTS (SELECT 1 FROM pedidos WHERE estado <> 'cancelado' AND (${TELEFONO} = ?3 OR cuenta = ?2))
    AND NOT EXISTS (SELECT 1 FROM pedidos WHERE cuenta = c.id AND ${TELEFONO} = ?3)`)
    .bind(codigo, cuenta, d.telefono, (d.correo ?? '').trim().toLowerCase()).first<string>('id');
}

/** Registra un pedido. Del navegador solo se toman los productos, cantidades y datos de entrega. */
export async function crearPedido(cuerpo: Record<string, unknown>, cuenta: string | null = null): Promise<Resultado> {
  const clave = String(cuerpo.claveUnica ?? '');
  if (!/^[0-9a-f-]{36}$/.test(clave)) return no('Solicitud no válida.');
  const repetido = () => env.DB.prepare('SELECT * FROM pedidos WHERE clave = ?').bind(clave).first<Fila>();
  const previo = await repetido();
  if (previo) return { ok: true, pedido: aPedido(previo) };

  const metodo = cuerpo.metodo;
  if (metodo !== 'contra-entrega' && metodo !== 'transferencia') return no('Selecciona cómo deseas pagar.');
  const crudo = (cuerpo.datos && typeof cuerpo.datos === 'object' ? cuerpo.datos : {}) as Record<string, unknown>;
  const campos = ['nombre', 'telefono', 'correo', 'departamento', 'municipio', 'zona', 'direccion', 'referencias', 'horario', 'recibe', 'telefonoRecibe'] as const;
  const { datos, errores } = validarDatos(Object.fromEntries(campos.map((c) => [c, typeof crudo[c] === 'string' ? crudo[c] : ['recibe', 'telefonoRecibe', 'horario'].includes(c) ? undefined : ''])) as unknown as DatosEntrega);
  const entrega = entregaPara(datos.departamento, datos.municipio);
  if (Object.keys(errores).length || !entrega) return no('Revisa tus datos de entrega.');

  const conPuntos = cuerpo.conPuntos === true;
  if (conPuntos && !cuenta) return no('Tu sesión terminó. Vuelve a entrar para usar tus puntos.', 401);

  const pedidas = (Array.isArray(cuerpo.lineas) ? cuerpo.lineas : []).slice(0, 50).filter((l) => l && typeof l === 'object') as Linea[];
  const productos = await productosAlDia();
  const c = cotizar(limpiarLineas(pedidas), new Map(aArticulos(productos).map((a) => [a.id, a])), entrega, metodo, conPuntos);
  if (c.avisos.length || c.total !== cuerpo.totalVisto) return no('Cambió un precio o la disponibilidad. Revisa tu pedido otra vez.', 409);
  if (!c.lineas.length) return no('Tu carrito está vacío.');
  if (metodo === 'contra-entrega' && !aceptaContraEntrega(entrega, c.total)) return no('Este pedido solo se puede pagar por transferencia.');

  if (conPuntos && !c.canje) return no('Este pedido no se puede pagar con puntos.');

  const recomienda = await quienRecomienda(cuerpo.recomendado, datos, cuenta);
  const referencia = nuevaReferencia();
  const estado: EstadoPedido = 'recibido';
  const compartido = new Map(productos.flatMap((p) => (p.existenciasTotales === undefined ? [] : p.variantes.map((v) => [v.id, p.slug] as const))));
  const db = env.DB;
  try {
    // Todo o nada: si otro cliente tomó la última unidad, la regla
    // "existencias >= 0" rechaza el conjunto y no se guarda el pedido.
    await db.batch([
      db.prepare('INSERT INTO pedidos (referencia, clave, creado, estado, entrega, metodo, datos, lineas, subtotal, descuento, recargo, envio, canje, cuenta, recomienda) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(referencia, clave, new Date().toISOString(), estado, entrega, metodo, JSON.stringify(datos), JSON.stringify(c.lineas), c.subtotal, c.descuento, c.recargo, c.envio, c.canje, cuenta, recomienda),
      // Si no alcanzan, la regla «puntos >= 0» rechaza todo el conjunto.
      ...(c.canje ? [
        db.prepare('UPDATE cuentas SET puntos = puntos - ? WHERE id = ?').bind(puntosNecesarios(c.canje), cuenta),
        db.prepare("INSERT INTO movimientos (cuenta, referencia, motivo, cantidad) VALUES (?, ?, 'canje', ?)").bind(cuenta, referencia, -puntosNecesarios(c.canje)),
      ] : []),
      db.prepare('INSERT INTO historial (referencia, cambio, quien) VALUES (?,?,?)').bind(referencia, `${nombreEstado[estado]}${recomienda ? ', por recomendación de otro cliente' : ''}`, 'Cliente'),
      ...c.lineas.filter((l) => compartido.get(l.id) !== cajaSorpresa).map((l) => (compartido.has(l.id)
        ? db.prepare('UPDATE productos SET existencias_totales = existencias_totales - ? WHERE slug = ?').bind(l.cantidad, compartido.get(l.id))
        : db.prepare('UPDATE variantes SET existencias = existencias - ? WHERE id = ?').bind(l.cantidad, l.id))),
    ]);
  } catch (e) {
    const gemelo = await repetido(); // doble clic: el otro envío ya lo guardó
    if (gemelo) return { ok: true, pedido: aPedido(gemelo) };
    if (/CHECK.*puntos/.test(String(e))) return no('Tus puntos no alcanzan para este pedido.', 409);
    if (String(e).includes('CHECK')) return no('Se agotó un producto de tu pedido. Revísalo otra vez.', 409);
    throw e;
  }
  olvidarProductos();
  const guardado = await pedido(referencia);
  return guardado ? { ok: true, pedido: guardado, nuevo: true } : no('No pudimos guardar el pedido.', 500);
}

/** Puntos que mueve un cambio de estado: se ganan al entregar; al cancelar o devolver se deshace lo que hubo. */
async function moverPuntos(p: Pedido, destino: EstadoPedido): Promise<{ motivo: 'compra' | 'devolucion'; cantidad: number } | null> {
  if (destino === 'entregado') { const n = puntosGanados(p); return n ? { motivo: 'compra', cantidad: n } : null; }
  if (destino !== 'cancelado' && destino !== 'devuelto') return null;
  // Se quitan los que se dieron ese día, aunque la regla haya cambiado después.
  const dados = async () => (await env.DB.prepare("SELECT SUM(cantidad) AS n FROM movimientos WHERE referencia = ? AND motivo = 'compra'").bind(p.referencia).first<{ n: number | null }>())?.n ?? 0;
  const cantidad = p.canje ? puntosNecesarios(p.canje) : p.estado === 'entregado' ? -(await dados()) : 0;
  return cantidad ? { motivo: 'devolucion', cantidad } : null;
}

/** Con `desde`, solo cambia si el pedido sigue en ese estado. */
export async function cambiarEstado(ref: string, nuevo: unknown, quien: string, desde?: EstadoPedido): Promise<Resultado> {
  const f = await fila(ref);
  const p = f && aPedido(f);
  if (!p) return no('No existe ese pedido.', 404);
  const destino = cambiosPermitidos(p).find((e) => e === nuevo);
  if (!destino || (desde && p.estado !== desde)) return no('Ese cambio de estado no está permitido.', 409);
  if (p.porConfirmar && !envioAparte(p) && ['pago-confirmado', 'enviado'].includes(destino)) return no('Primero indique el costo del envío.', 409);

  const db = env.DB;
  const vigente = 'EXISTS (SELECT 1 FROM pedidos WHERE referencia = ? AND estado = ?)';
  // Cancelar devuelve las unidades, una sola vez aunque se pulse dos veces.
  const devolver = destino !== 'cancelado' ? [] : p.lineas.flatMap((l) => [
    db.prepare(`UPDATE productos SET existencias_totales = existencias_totales + ? WHERE existencias_totales IS NOT NULL AND slug <> ? AND slug = (SELECT producto FROM variantes WHERE id = ?) AND ${vigente}`).bind(l.cantidad, cajaSorpresa, l.id, ref, p.estado),
    db.prepare(`UPDATE variantes SET existencias = existencias + ? WHERE id = ? AND (SELECT existencias_totales FROM productos WHERE slug = variantes.producto) IS NULL AND ${vigente}`).bind(l.cantidad, l.id, ref, p.estado),
  ]);
  const mueve = f.cuenta ? await moverPuntos(p, destino) : null;
  // Quien recomendó gana al entregarse la primera compra de su amigo; si se devuelve, se le quitan.
  const { porRecomendar } = puntos;
  const primera = `NOT EXISTS (SELECT 1 FROM movimientos m JOIN pedidos p ON p.referencia = m.referencia WHERE m.motivo = 'recomendacion' AND json_extract(p.datos, '$.telefono') = ?)`;
  const ganada = "EXISTS (SELECT 1 FROM movimientos WHERE referencia = ? AND motivo = 'recomendacion')";
  const premio = !f.recomienda ? [] : destino === 'entregado' ? [
    db.prepare(`UPDATE cuentas SET puntos = puntos + ? WHERE id = ? AND ${primera} AND ${vigente}`).bind(porRecomendar, f.recomienda, p.datos.telefono, ref, p.estado),
    db.prepare(`INSERT INTO movimientos (cuenta, referencia, motivo, cantidad) SELECT id, ?, 'recomendacion', ? FROM cuentas WHERE id = ? AND ${primera} AND ${vigente}`).bind(ref, porRecomendar, f.recomienda, p.datos.telefono, ref, p.estado),
  ] : destino === 'devuelto' ? [
    db.prepare(`UPDATE cuentas SET puntos = MAX(0, puntos - ?) WHERE id = ? AND ${ganada} AND ${vigente}`).bind(porRecomendar, f.recomienda, ref, ref, p.estado),
    db.prepare(`INSERT INTO movimientos (cuenta, referencia, motivo, cantidad) SELECT id, ?, 'recomendacion-devuelta', ? FROM cuentas WHERE id = ? AND ${ganada} AND ${vigente}`).bind(ref, -porRecomendar, f.recomienda, ref, ref, p.estado),
  ] : [];
  await db.batch([
    ...devolver,
    ...premio,
    ...(mueve ? [
      db.prepare(`INSERT INTO movimientos (cuenta, referencia, motivo, cantidad) SELECT id, ?, ?, ? FROM cuentas WHERE id = ? AND ${vigente}`).bind(ref, mueve.motivo, mueve.cantidad, f.cuenta, ref, p.estado),
      db.prepare(`UPDATE cuentas SET puntos = MAX(0, puntos + ?) WHERE id = ? AND ${vigente}`).bind(mueve.cantidad, f.cuenta, ref, p.estado),
    ] : []),
    db.prepare(`INSERT INTO historial (referencia, cambio, quien) SELECT ?, ?, ? WHERE ${vigente}`).bind(ref, nombreEstado[destino], quien, ref, p.estado),
    db.prepare('UPDATE pedidos SET estado = ? WHERE referencia = ? AND estado = ?').bind(destino, ref, p.estado),
  ]);
  olvidarProductos();
  return { ok: true, pedido: (await pedido(ref))! };
}

const DIAS_SIN_CAMBIOS = 5;
const automatico = 'Automático';
const VENCE = `julianday((SELECT MAX(fecha) FROM historial h WHERE h.referencia = p.referencia)) + ${DIAS_SIN_CAMBIOS}`;

/** Cuándo se borra cada pedido que nadie ha atendido. */
export const vencimientos = async () => new Map((await env.DB.prepare(`SELECT referencia, strftime('%Y-%m-%dT%H:%M:%SZ', ${VENCE}) AS vence FROM pedidos p WHERE estado = 'recibido'`)
  .all<{ referencia: string; vence: string }>()).results.map((f) => [f.referencia, f.vence]));

/**
 * Borra los pedidos que siguen en «recibido» cinco días después de su último cambio.
 * Antes los cancela, para devolver unidades y puntos; si algo falla a medias, la próxima vez termina.
 */
export async function borrarVencidos(): Promise<void> {
  const db = env.DB;
  const { results } = await db.prepare(`SELECT referencia FROM pedidos p WHERE estado = 'recibido' AND ${VENCE} <= julianday('now') LIMIT 50`).all<{ referencia: string }>();
  for (const { referencia } of results) await cambiarEstado(referencia, 'cancelado', automatico, 'recibido');
  const refs = (await db.prepare("SELECT referencia FROM pedidos p WHERE estado = 'cancelado' AND EXISTS (SELECT 1 FROM historial h WHERE h.referencia = p.referencia AND h.quien = ?)")
    .bind(automatico).all<{ referencia: string }>()).results.map((f) => f.referencia);
  if (!refs.length) return;
  const lista = JSON.stringify(refs);
  await db.batch(['historial', 'pedidos'].map((t) => db.prepare(`DELETE FROM ${t} WHERE referencia IN (SELECT value FROM json_each(?))`).bind(lista)));
}

export async function guardarEnvio(ref: string, envio: unknown, guia: unknown, quien: string): Promise<Resultado> {
  const p = await pedido(ref);
  if (!p) return no('No existe ese pedido.', 404);
  const sinCosto = envio === null && p.envio === null && envioAparte(p);
  if (!sinCosto && (typeof envio !== 'number' || !Number.isInteger(envio) || envio < 0 || envio > 100_000)) return no('Escriba un costo de envío entre Q0 y Q1,000.');
  const limpia = String(guia ?? '').trim().slice(0, 60);
  const cerrado = p.estado !== 'recibido' && envio !== p.envio && p.envio !== null;
  if (cerrado) return no('El costo ya no se puede cambiar en este estado.', 409);
  await env.DB.batch([
    env.DB.prepare('UPDATE pedidos SET envio = ?, guia = ? WHERE referencia = ?').bind(envio, limpia, ref),
    env.DB.prepare('INSERT INTO historial (referencia, cambio, quien) VALUES (?,?,?)').bind(ref, `${sinCosto ? 'Envío por pagar al recibir' : `Envío Q${(Number(envio) / 100).toFixed(2)}`}${limpia ? `, guía ${limpia}` : ''}`, quien),
  ]);
  return { ok: true, pedido: (await pedido(ref))! };
}
