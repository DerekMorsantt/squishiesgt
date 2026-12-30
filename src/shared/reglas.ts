/**
 * Reglas de compra. No dependen del navegador, para que el servidor
 * use exactamente las mismas cuando exista.
 */
import { descuento as promocion, envios, maximoPorArticulo } from '@/data/tienda';
import { departamentos, zonasCapital } from '@/data/guatemala';
import { cantidadPuntos, puntosNecesarios } from './puntos';
import { horarioValido, TODO_EL_DIA } from './horario';
import type { Articulo, DatosEntrega, Entrega, EstadoPedido, Linea, LineaPedido, MetodoPago } from './tipos';

export const esCapital = (departamento: string, municipio: string) =>
  departamento === 'Guatemala' && municipio === 'Guatemala';

/** Depende solo del departamento. null si falta o si el municipio no le corresponde. */
export function entregaPara(departamento: string, municipio: string): Entrega | null {
  if (!Object.hasOwn(departamentos, departamento)) return null;
  if (municipio && !departamentos[departamento]?.includes(municipio)) return null;
  return (envios.cubreMensajero as readonly string[]).includes(departamento) ? 'mensajero' : 'forza';
}

export const nombreEntrega: Record<Entrega, string> = {
  mensajero: 'Servicio a domicilio',
  forza: 'Forza Delivery',
};

/** Por Forza, o si recibe otra persona, la transferencia se hace antes de enviar. */
export const pagaAntes = (entrega: Entrega | null, recibeOtra: boolean): boolean => entrega === 'forza' || recibeOtra;

export const nombrePago = (metodo: MetodoPago, entrega: Entrega | null, recibeOtra = false): string =>
  metodo === 'contra-entrega' ? 'Efectivo al recibir' : pagaAntes(entrega, recibeOtra) ? 'Transferencia antes del envío' : 'Transferencia al recibir';

/**
 * Con transferencia por Forza, el envío puede pagarse al recibir el paquete,
 * así que el pedido avanza aunque su costo todavía no se conozca.
 */
export const envioAparte = (p: { entrega: Entrega; metodo: MetodoPago }): boolean => p.entrega === 'forza' && p.metodo === 'transferencia';

export const nombreEstado: Record<EstadoPedido, string> = {
  recibido: 'Pedido recibido',
  'pago-confirmado': 'Pago confirmado',
  preparando: 'Preparando pedido',
  enviado: 'Enviado',
  'en-transito': 'En tránsito',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
  devuelto: 'Devuelto',
};

export function aceptaContraEntrega(entrega: Entrega, total: number): boolean {
  return entrega === 'mensajero' || total <= envios.maximoContraEntregaForza;
}

/** Une repetidos y descarta cantidades imposibles. */
export function limpiarLineas(lineas: readonly Linea[]): Linea[] {
  const suma = new Map<string, number>();
  for (const { id, cantidad } of lineas) {
    if (typeof id !== 'string' || !Number.isInteger(cantidad) || cantidad < 1) continue;
    suma.set(id, Math.min((suma.get(id) ?? 0) + cantidad, maximoPorArticulo));
  }
  return [...suma].map(([id, cantidad]) => ({ id, cantidad }));
}

export interface Cotizacion {
  lineas: LineaPedido[];
  /** Cambios hechos por falta de existencias, para avisarle al cliente. */
  avisos: string[];
  /** Suma de los precios conocidos. */
  subtotal: number;
  descuento: number;
  canje: number;
  recargo: number;
  envio: number | null;
  total: number;
  /** Hay productos sin precio definido. */
  faltanPrecios: boolean;
}

/** Unidades que admite un artículo, según lo que ya hay de sus otros colores. */
export function maximoDe(a: Articulo, lineas: readonly Linea[], catalogo: ReadonlyMap<string, Articulo>): number {
  const otros = lineas.reduce((t, l) => t + (l.id !== a.id && catalogo.get(l.id)?.slug === a.slug ? l.cantidad : 0), 0);
  return Math.max(0, Math.min(maximoPorArticulo, a.existencias, (a.existenciasTotales ?? Infinity) - otros));
}

/** Calcula el pedido desde el catálogo. Nunca recibe precios del cliente. */
export function cotizar(lineas: readonly Linea[], catalogo: ReadonlyMap<string, Articulo>, entrega: Entrega | null, metodo: MetodoPago | null = null, conPuntos = false): Cotizacion {
  const avisos: string[] = [];
  const resultado: LineaPedido[] = [];
  for (const { id, cantidad } of limpiarLineas(lineas)) {
    const a = catalogo.get(id);
    const titulo = a ? [a.nombre, a.variante].filter(Boolean).join(', ') : 'Un producto';
    if (!a || a.existencias < 1) {
      avisos.push(`${titulo} ya no está disponible y se retiró de tu carrito.`);
      continue;
    }
    const maximo = maximoDe(a, resultado, catalogo);
    if (maximo < 1) {
      avisos.push(`Ya no quedan más unidades de ${a.nombre}. Retiramos ${titulo}.`);
      continue;
    }
    const final = Math.min(cantidad, maximo);
    if (final < cantidad) avisos.push(`De ${titulo} solo hay ${maximo} ${maximo === 1 ? 'disponible' : 'disponibles'}. Ajustamos la cantidad.`);
    resultado.push({ id, nombre: a.nombre, variante: a.variante, imagen: a.imagen, precio: a.precio, cantidad: final, ...(a.preventa ? { preventa: a.preventa } : {}) });
  }
  const subtotal = resultado.reduce((t, l) => t + (l.precio ?? 0) * l.cantidad, 0);
  const envio = entrega ? envios.tarifas[entrega] : null;
  const unidades = resultado.reduce((t, l) => t + l.cantidad, 0);
  const descuento = unidades >= promocion.desde ? Math.round((subtotal * promocion.porcentaje) / 100) : 0;
  const faltanPrecios = resultado.some((l) => l.precio === null);
  // Los puntos pagan todos los productos o ninguno. El envío se paga aparte.
  const canje = conPuntos && !faltanPrecios ? subtotal - descuento : 0;
  // Se calcula sobre los productos ya con descuento, sin el envío, que Forza cobra según el destino.
  const recargo = entrega === 'forza' && metodo === 'contra-entrega' ? Math.round(((subtotal - descuento - canje) * envios.recargoContraEntregaForza) / 100) : 0;
  return { lineas: resultado, avisos, subtotal, descuento, canje, recargo, envio, total: subtotal - descuento - canje + recargo + (envio ?? 0), faltanPrecios };
}

/** Renglones del cobro, con el mismo texto en toda la tienda. Montos en centavos; null = por confirmar. */
export function desglose(c: Pick<Cotizacion, 'subtotal' | 'descuento' | 'canje' | 'recargo' | 'envio' | 'total'>): { clave: string; texto: string; monto: number | null }[] {
  return [
    { clave: 'subtotal', texto: 'Subtotal', monto: c.subtotal },
    ...(c.descuento ? [{ clave: 'descuento', texto: `Descuento del ${promocion.porcentaje} %`, monto: -c.descuento }] : []),
    ...(c.canje ? [{ clave: 'canje', texto: `Pagado con ${cantidadPuntos(puntosNecesarios(c.canje))}`, monto: -c.canje }] : []),
    ...(c.recargo ? [{ clave: 'recargo', texto: `Recargo del ${envios.recargoContraEntregaForza} % por pago contra entrega con Forza`, monto: c.recargo }] : []),
    { clave: 'envio', texto: 'Envío', monto: c.envio },
    { clave: 'total', texto: c.envio === null ? 'Total sin envío' : 'Total', monto: c.total },
  ];
}

/** Deja 8 dígitos o devuelve null. Acepta +502, espacios y guiones. */
export function normalizarTelefono(valor: string): string | null {
  const digitos = valor.replace(/[\s()-]/g, '').replace(/^(\+|00)?502(?=\d{8}$)/, '');
  return /^[2-7]\d{7}$/.test(digitos) ? digitos : null;
}

export type Errores = Partial<Record<keyof DatosEntrega, string>>;

export function validarDatos(crudo: DatosEntrega): { datos: DatosEntrega; errores: Errores } {
  const datos = Object.fromEntries(
    Object.entries(crudo).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v).trim().replace(/\s+/g, ' ')]),
  ) as unknown as DatosEntrega;
  const errores: Errores = {};

  if (datos.nombre.length < 5 || datos.nombre.length > 100 || !datos.nombre.includes(' ')) errores.nombre = 'Escribe tu nombre y apellido.';

  const telefono = normalizarTelefono(datos.telefono);
  if (telefono) datos.telefono = telefono;
  else errores.telefono = 'Escribe un número de Guatemala de 8 dígitos.';

  if (datos.correo && (datos.correo.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(datos.correo))) errores.correo = 'Revisa el correo; parece incompleto.';

  if (!Object.hasOwn(departamentos, datos.departamento)) errores.departamento = 'Selecciona tu departamento.';
  else if (!departamentos[datos.departamento]?.includes(datos.municipio)) errores.municipio = 'Selecciona tu municipio.';

  if (!esCapital(datos.departamento, datos.municipio)) datos.zona = '';
  else if (!zonasCapital.includes(datos.zona)) errores.zona = 'Selecciona tu zona.';

  if (datos.direccion.length < 8 || datos.direccion.length > 200) errores.direccion = 'Escribe la dirección completa: calle, avenida y número.';
  if (datos.referencias.length < 5 || datos.referencias.length > 200) errores.referencias = 'Agrega una referencia para ubicar la dirección.';

  if (!horarioValido(datos.horario ??= TODO_EL_DIA)) errores.horario = 'Selecciona un horario válido.';

  // Que el campo venga, aunque vacío, significa que lo recibe otra persona: nunca se ignora.
  if (datos.recibe !== undefined || datos.telefonoRecibe !== undefined) {
    if ((datos.recibe ?? '').length < 5 || (datos.recibe ?? '').length > 100 || !datos.recibe?.includes(' ')) errores.recibe = 'Escribe el nombre y apellido de quien recibe.';
    const suyo = normalizarTelefono(datos.telefonoRecibe ?? '');
    if (suyo) datos.telefonoRecibe = suyo;
    else errores.telefonoRecibe = 'Escribe un número de Guatemala de 8 dígitos.';
  }
  return { datos, errores };
}
