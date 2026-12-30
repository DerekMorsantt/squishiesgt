/** Tipos compartidos por la tienda y, más adelante, por el servidor. */

export interface Variante {
  id: string;
  /** Vacío cuando el producto tiene una sola presentación. */
  nombre: string;
  /** En centavos: Q45.00 = 4500. null = por confirmar. */
  precio: number | null;
  existencias: number;
  /** Precio normal, mayor que el actual, cuando está en oferta. */
  precioAntes?: number;
  /** Fotos dentro de public/. La primera es la principal. */
  fotos: [string, ...string[]];
}

export interface Producto {
  slug: string;
  nombre: string;
  descripcion: string;
  /** Slug de la categoría o subcategoría. */
  categoria: string;
  /** Foto para el catálogo. */
  portada: string;
  /** Video corto del producto, dentro de public/ o subido desde el panel. */
  video?: string;
  /** De 1 (muy suave) a 4 (firme). Ausente = no se muestra. */
  suavidad?: number;
  /** Cuánto mide, en milímetros. Ausente = no se muestra. */
  tamano?: number;
  /** Fecha aproximada de llegada, en palabras. Con ella, el producto se vende en preventa. */
  preventa?: string;
  /** Edad y advertencia impresas en el empaque. */
  edad: string;
  aviso: string;
  /** Elegido por la administración para «Los más vendidos». */
  destacado: boolean;
  nuevo: boolean;
  activo: boolean;
  /** Slugs de `tipos` en catalogo.ts, para filtrar. */
  tipos: string[];
  /** Sus opciones son estilos y no colores. */
  estilos?: boolean;
  /** Unidades en total cuando las opciones comparten las existencias. */
  existenciasTotales?: number;
  variantes: [Variante, ...Variante[]];
}

export interface Categoria {
  slug: string;
  nombre: string;
  descripcion?: string;
  /** Slug de la categoría superior. Ausente en las principales. */
  superior?: string;
}

/** Lo que el navegador necesita para dibujar el carrito. */
export interface Articulo {
  id: string;
  slug: string;
  nombre: string;
  variante: string;
  precio: number | null;
  existencias: number;
  categoria?: string;
  tipos?: string[];
  preventa?: string;
  /** Límite sumado entre todos los colores del mismo producto. */
  existenciasTotales?: number;
  imagen: string;
}

/** Comentario de un cliente, ya aprobado. */
export interface Opinion {
  nombre: string;
  estrellas: number;
  texto: string;
  foto?: string;
}

export interface Linea {
  id: string;
  cantidad: number;
}

export type Entrega = 'mensajero' | 'forza';
export type MetodoPago = 'contra-entrega' | 'transferencia';

export type EstadoPedido =
  | 'recibido' | 'pago-confirmado' | 'preparando'
  | 'enviado' | 'en-transito' | 'entregado' | 'cancelado' | 'devuelto';

export interface DatosEntrega {
  nombre: string;
  telefono: string;
  correo: string;
  departamento: string;
  municipio: string;
  zona: string;
  direccion: string;
  referencias: string;
  /** «todo» o «8-17». Ver horario.ts. */
  horario?: string;
  /** Solo cuando el pedido lo recibe otra persona. */
  recibe?: string;
  telefonoRecibe?: string;
}

export interface LineaPedido {
  id: string;
  nombre: string;
  variante: string;
  imagen: string;
  precio: number | null;
  cantidad: number;
  preventa?: string;
}

export interface Pedido {
  referencia: string;
  /** Evita que el mismo intento de compra cree dos pedidos. */
  claveUnica: string;
  creado: string;
  estado: EstadoPedido;
  entrega: Entrega;
  metodo: MetodoPago;
  datos: DatosEntrega;
  lineas: LineaPedido[];
  subtotal: number;
  /** Se resta del subtotal. */
  descuento: number;
  /** Centavos de productos pagados con puntos: todos o ninguno. */
  canje: number;
  /** Cobro adicional por pagar contra entrega con Forza. */
  recargo: number;
  envio: number | null;
  /** Suma de los montos conocidos. */
  total: number;
  /** Falta confirmar algún precio o el envío. */
  porConfirmar: boolean;
  /** Número de guía de Forza. */
  guia?: string;
}
