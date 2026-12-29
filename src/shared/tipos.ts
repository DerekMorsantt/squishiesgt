/** Tipos compartidos por la tienda y, más adelante, por el servidor. */

export type Figura =
  | 'nube' | 'estrella' | 'gato' | 'oso' | 'rana' | 'pulpo'
  | 'fresa' | 'aguacate' | 'dona' | 'pan' | 'fantasma' | 'hongo';

export interface Arte {
  figura: Figura;
  base: string;
  sombra: string;
}

export interface Variante {
  id: string;
  /** Vacío cuando el producto tiene una sola presentación. */
  nombre: string;
  /** Precio en centavos de quetzal: Q45.00 = 4500. */
  precio: number;
  existencias: number;
  /** Fotos dentro de public/, por ejemplo "productos/nube-lila-1.webp". */
  fotos?: string[];
  /** Ilustración que se muestra mientras no haya fotos. */
  arte: Arte;
}

export type Tamano = 'Mini' | 'Mediano' | 'Grande';

export interface Producto {
  slug: string;
  nombre: string;
  descripcion: string;
  /** Slug de la subcategoría. */
  categoria: string;
  tamano: Tamano;
  destacado: boolean;
  nuevo: boolean;
  activo: boolean;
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
  precio: number;
  existencias: number;
  imagen: string;
}

export interface Linea {
  id: string;
  cantidad: number;
}

export type Entrega = 'mensajero' | 'forza';
export type MetodoPago = 'contra-entrega' | 'transferencia';

export type EstadoPedido =
  | 'recibido' | 'pago-pendiente' | 'pago-confirmado' | 'preparando'
  | 'enviado' | 'en-transito' | 'entregado' | 'cancelado' | 'devuelto';

export interface DatosEntrega {
  nombre: string;
  telefono: string;
  correo: string;
  nit: string;
  departamento: string;
  municipio: string;
  zona: string;
  direccion: string;
  referencias: string;
}

export interface LineaPedido {
  id: string;
  nombre: string;
  variante: string;
  imagen: string;
  precio: number;
  cantidad: number;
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
  envio: number;
  total: number;
  comprobante?: string;
}
