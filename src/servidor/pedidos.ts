import { env } from 'cloudflare:workers';
import { aArticulos } from '@/data/articulos';
import { cajaSorpresa } from '@/data/catalogo';
import { cambiosPermitidos } from '@/shared/estados';
import { aceptaContraEntrega, cotizar, entregaPara, envioAparte, limpiarLineas, nombreEstado, validarDatos } from '@/shared/reglas';
import { nuevaReferencia } from '@/shared/referencia';
import type { DatosEntrega, EstadoPedido, Linea, LineaPedido, MetodoPago, Pedido } from '@/shared/tipos';
import { productosActivos } from './fuente';

interface Fila {
  referencia: string; clave: string; creado: string; estado: EstadoPedido; entrega: Pedido['entrega']; metodo: MetodoPago;
  datos: string; lineas: string; subtotal: number; descuento: number; recargo: number; envio: number | null; guia: string;
  comprobante: string | null; comprobante_archivo: string | null;
}

function aPedido(f: Fila): Pedido {
  const lineas = JSON.parse(f.lineas) as LineaPedido[];
  return {
    referencia: f.referencia, claveUnica: f.clave, creado: f.creado, estado: f.estado, entrega: f.entrega, metodo: f.metodo,
    datos: JSON.parse(f.datos), lineas, subtotal: f.subtotal, descuento: f.descuento, recargo: f.recargo, envio: f.envio, total: f.subtotal - f.descuento + f.recargo + (f.envio ?? 0),
    porConfirmar: f.envio === null || lineas.some((l) => l.precio === null),
    ...(f.guia ? { guia: f.guia } : {}), ...(f.comprobante ? { comprobante: f.comprobante } : {}),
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
export const historialDe = async (ref: string) =>
  (await env.DB.prepare('SELECT fecha, cambio, quien FROM historial WHERE referencia = ? ORDER BY id DESC').bind(ref).all<{ fecha: string; cambio: string; quien: string }>()).results;

export type Resultado = { ok: true; pedido: Pedido; nuevo?: boolean } | { ok: false; mensaje: string; estado: number };
const no = (mensaje: string, estado = 400): Resultado => ({ ok: false, mensaje, estado });

/** Registra un pedido. Del navegador solo se toman los productos, cantidades y datos de entrega. */
export async function crearPedido(cuerpo: Record<string, unknown>): Promise<Resultado> {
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

  const pedidas = (Array.isArray(cuerpo.lineas) ? cuerpo.lineas : []).slice(0, 50).filter((l) => l && typeof l === 'object') as Linea[];
  const productos = await productosActivos();
  const c = cotizar(limpiarLineas(pedidas), new Map(aArticulos(productos).map((a) => [a.id, a])), entrega, metodo);
  if (c.avisos.length || c.total !== cuerpo.totalVisto) return no('Cambió un precio o la disponibilidad. Revisa tu pedido otra vez.', 409);
  if (!c.lineas.length) return no('Tu carrito está vacío.');
  if (metodo === 'contra-entrega' && !aceptaContraEntrega(entrega, c.total)) return no('Este pedido solo se puede pagar por transferencia.');

  const referencia = nuevaReferencia();
  const estado: EstadoPedido = 'recibido';
  const compartido = new Map(productos.flatMap((p) => (p.existenciasTotales === undefined ? [] : p.variantes.map((v) => [v.id, p.slug] as const))));
  const db = env.DB;
  try {
    // Todo o nada: si otro cliente tomó la última unidad, la regla
    // "existencias >= 0" rechaza el conjunto y no se guarda el pedido.
    await db.batch([
      db.prepare('INSERT INTO pedidos (referencia, clave, creado, estado, entrega, metodo, datos, lineas, subtotal, descuento, recargo, envio) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
        .bind(referencia, clave, new Date().toISOString(), estado, entrega, metodo, JSON.stringify(datos), JSON.stringify(c.lineas), c.subtotal, c.descuento, c.recargo, c.envio),
      db.prepare('INSERT INTO historial (referencia, cambio, quien) VALUES (?,?,?)').bind(referencia, nombreEstado[estado], 'Cliente'),
      ...c.lineas.filter((l) => compartido.get(l.id) !== cajaSorpresa).map((l) => (compartido.has(l.id)
        ? db.prepare('UPDATE productos SET existencias_totales = existencias_totales - ? WHERE slug = ?').bind(l.cantidad, compartido.get(l.id))
        : db.prepare('UPDATE variantes SET existencias = existencias - ? WHERE id = ?').bind(l.cantidad, l.id))),
    ]);
  } catch (e) {
    const gemelo = await repetido(); // doble clic: el otro envío ya lo guardó
    if (gemelo) return { ok: true, pedido: aPedido(gemelo) };
    if (String(e).includes('CHECK')) return no('Se agotó un producto de tu pedido. Revísalo otra vez.', 409);
    throw e;
  }
  const guardado = await pedido(referencia);
  return guardado ? { ok: true, pedido: guardado, nuevo: true } : no('No pudimos guardar el pedido.', 500);
}

export async function cambiarEstado(ref: string, nuevo: unknown, quien: string): Promise<Resultado> {
  const p = await pedido(ref);
  if (!p) return no('No existe ese pedido.', 404);
  const destino = cambiosPermitidos(p).find((e) => e === nuevo);
  if (!destino) return no('Ese cambio de estado no está permitido.', 409);
  if (p.porConfirmar && !envioAparte(p) && ['pago-confirmado', 'enviado'].includes(destino)) return no('Primero indique el costo del envío.', 409);

  const db = env.DB;
  const vigente = 'EXISTS (SELECT 1 FROM pedidos WHERE referencia = ? AND estado = ?)';
  // Cancelar devuelve las unidades, una sola vez aunque se pulse dos veces.
  const devolver = destino !== 'cancelado' ? [] : p.lineas.filter((l) => !l.id.startsWith(cajaSorpresa)).flatMap((l) => [
    db.prepare(`UPDATE productos SET existencias_totales = existencias_totales + ? WHERE existencias_totales IS NOT NULL AND slug = (SELECT producto FROM variantes WHERE id = ?) AND ${vigente}`).bind(l.cantidad, l.id, ref, p.estado),
    db.prepare(`UPDATE variantes SET existencias = existencias + ? WHERE id = ? AND (SELECT existencias_totales FROM productos WHERE slug = variantes.producto) IS NULL AND ${vigente}`).bind(l.cantidad, l.id, ref, p.estado),
  ]);
  await db.batch([
    ...devolver,
    db.prepare(`INSERT INTO historial (referencia, cambio, quien) SELECT ?, ?, ? WHERE ${vigente}`).bind(ref, nombreEstado[destino], quien, ref, p.estado),
    db.prepare('UPDATE pedidos SET estado = ? WHERE referencia = ? AND estado = ?').bind(destino, ref, p.estado),
  ]);
  return { ok: true, pedido: (await pedido(ref))! };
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

export async function guardarComprobante(p: Pedido, bytes: ArrayBuffer, tipo: string, nombre: string): Promise<void> {
  const archivo = `${p.referencia}/${crypto.randomUUID()}.${tipo}`;
  await env.COMPROBANTES.put(archivo, bytes);
  await env.DB.batch([
    env.DB.prepare('UPDATE pedidos SET comprobante = ?, comprobante_archivo = ? WHERE referencia = ?').bind(nombre, archivo, p.referencia),
    env.DB.prepare('INSERT INTO historial (referencia, cambio, quien) VALUES (?,?,?)').bind(p.referencia, 'Comprobante recibido, por verificar', 'Cliente'),
  ]);
}

export async function abrirComprobante(ref: string) {
  const f = await fila(ref);
  return f?.comprobante_archivo ? { archivo: f.comprobante_archivo, objeto: await env.COMPROBANTES.get(f.comprobante_archivo) } : null;
}
