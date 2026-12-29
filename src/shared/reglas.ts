/**
 * Reglas de compra. No dependen del navegador, para que el servidor
 * use exactamente las mismas cuando exista.
 */
import { envios, maximoPorArticulo } from '@/data/tienda';
import { departamentos, zonasCapital } from '@/data/guatemala';
import type { Articulo, DatosEntrega, Entrega, EstadoPedido, Linea, LineaPedido, MetodoPago } from './tipos';

export const esCapital = (departamento: string, municipio: string) =>
  departamento === 'Guatemala' && municipio === 'Guatemala';

/** null mientras no se haya elegido un municipio válido. */
export function entregaPara(departamento: string, municipio: string): Entrega | null {
  if (!Object.hasOwn(departamentos, departamento)) return null;
  if (!departamentos[departamento]?.includes(municipio)) return null;
  return (envios.cubreMensajero as readonly string[]).includes(`${departamento}/${municipio}`) ? 'mensajero' : 'forza';
}

export const nombreEntrega: Record<Entrega, string> = {
  mensajero: 'Mensajero a domicilio',
  forza: 'Forza Delivery',
};

export const nombreMetodo: Record<MetodoPago, string> = {
  'contra-entrega': 'Pago contra entrega',
  transferencia: 'Transferencia bancaria',
};

export const nombreEstado: Record<EstadoPedido, string> = {
  recibido: 'Pedido recibido',
  'pago-pendiente': 'Pago pendiente',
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
export function cotizar(lineas: readonly Linea[], catalogo: ReadonlyMap<string, Articulo>, entrega: Entrega | null): Cotizacion {
  const avisos: string[] = [];
  const resultado: LineaPedido[] = [];
  for (const { id, cantidad } of limpiarLineas(lineas)) {
    const a = catalogo.get(id);
    const titulo = a ? [a.nombre, a.variante].filter(Boolean).join(', ') : 'Un producto';
    if (!a || a.existencias < 1) {
      avisos.push(`${titulo} ya no está disponible y se retiró de su carrito.`);
      continue;
    }
    const maximo = maximoDe(a, resultado, catalogo);
    if (maximo < 1) {
      avisos.push(`Ya no quedan más unidades de ${a.nombre}. Retiramos ${titulo}.`);
      continue;
    }
    const final = Math.min(cantidad, maximo);
    if (final < cantidad) avisos.push(`De ${titulo} solo hay ${maximo} ${maximo === 1 ? 'disponible' : 'disponibles'}. Ajustamos la cantidad.`);
    resultado.push({ id, nombre: a.nombre, variante: a.variante, imagen: a.imagen, precio: a.precio, cantidad: final });
  }
  const subtotal = resultado.reduce((t, l) => t + (l.precio ?? 0) * l.cantidad, 0);
  const envio = entrega ? envios.tarifas[entrega] : null;
  return { lineas: resultado, avisos, subtotal, envio, total: subtotal + (envio ?? 0), faltanPrecios: resultado.some((l) => l.precio === null) };
}

/** Deja 8 dígitos o devuelve null. Acepta +502, espacios y guiones. */
export function normalizarTelefono(valor: string): string | null {
  const digitos = valor.replace(/[\s()-]/g, '').replace(/^(\+|00)?502(?=\d{8}$)/, '');
  return /^[2-7]\d{7}$/.test(digitos) ? digitos : null;
}

/** NIT con dígito verificador, DPI de 13 dígitos o CF. Vacío equivale a CF. */
export function normalizarNit(valor: string): string | null {
  const v = valor.toUpperCase().replace(/[\s./-]/g, '');
  if (v === '' || v === 'CF') return 'CF';
  if (/^\d{13}$/.test(v)) return v;
  if (!/^\d{1,11}[\dK]$/.test(v)) return null;
  const cuerpo = v.slice(0, -1);
  const suma = [...cuerpo].reduce((t, d, i) => t + Number(d) * (cuerpo.length + 1 - i), 0);
  const digito = (11 - (suma % 11)) % 11;
  return v.endsWith(digito === 10 ? 'K' : String(digito)) ? v : null;
}

export type Errores = Partial<Record<keyof DatosEntrega, string>>;

export function validarDatos(crudo: DatosEntrega): { datos: DatosEntrega; errores: Errores } {
  const datos = Object.fromEntries(
    Object.entries(crudo).map(([k, v]) => [k, String(v).trim().replace(/\s+/g, ' ')]),
  ) as unknown as DatosEntrega;
  const errores: Errores = {};

  if (datos.nombre.length < 5 || datos.nombre.length > 100 || !datos.nombre.includes(' ')) errores.nombre = 'Escriba su nombre y apellido.';

  const telefono = normalizarTelefono(datos.telefono);
  if (telefono) datos.telefono = telefono;
  else errores.telefono = 'Escriba un número de Guatemala de 8 dígitos.';

  if (datos.correo && (datos.correo.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(datos.correo))) errores.correo = 'Revise el correo; parece incompleto.';

  const nit = normalizarNit(datos.nit);
  if (nit) datos.nit = nit;
  else errores.nit = 'Ese NIT no es válido. Déjelo vacío para consumidor final.';

  if (!Object.hasOwn(departamentos, datos.departamento)) errores.departamento = 'Seleccione su departamento.';
  else if (!departamentos[datos.departamento]?.includes(datos.municipio)) errores.municipio = 'Seleccione su municipio.';

  if (!esCapital(datos.departamento, datos.municipio)) datos.zona = '';
  else if (!zonasCapital.includes(datos.zona)) errores.zona = 'Seleccione su zona.';

  if (datos.direccion.length < 8 || datos.direccion.length > 200) errores.direccion = 'Escriba la dirección completa: calle, avenida y número.';
  if (datos.referencias.length < 5 || datos.referencias.length > 200) errores.referencias = 'Agregue una referencia para ubicar la dirección.';

  return { datos, errores };
}
