/**
 * Configuración de la tienda. Todo lo que dice "pendiente" debe
 * completarse con datos reales antes de vender.
 */
export const tienda = {
  nombre: 'Squishgt',
  descripcion:
    'Squishies en Guatemala, con entrega por mensajero en el departamento de Guatemala y por Forza en los demás departamentos.',

  /**
   * true  = vista previa: los pedidos se guardan solo en el navegador,
   *         el sitio lo avisa y los buscadores no lo indexan.
   * Se apaga sola al compilar con servidor (npm run build:nube).
   */
  vistaPrevia: import.meta.env.PUBLIC_SERVIDOR !== '1',

  /** Con código de país y sin espacios. */
  whatsapp: '50254599422',
  instagram: 'https://www.instagram.com/squishiesgt',
  facebook: 'https://www.facebook.com/share/1AUAZ9gath/',

  /** Cuenta que recibe las transferencias. Se muestra al cliente al confirmar su pedido. */
  cuenta: { banco: 'Banco Industrial', tipo: 'Monetaria', numero: '7176943137', titular: 'Gonzalez Guerra Emily Dayana' },
} as const;

/** Tarifas en centavos. null = varía según el destino y se confirma con el cliente. */
export const envios = {
  tarifas: { mensajero: 3000, forza: null } as Record<'mensajero' | 'forza', number | null>,
  /**
   * Departamentos que atiende el mensajero, en todos sus municipios.
   * Todo lo demás se envía por Forza.
   */
  cubreMensajero: ['Guatemala'],
  /** El envío es gratis cuando los productos suman MÁS de este monto. null = nunca. */
  gratisDesde: { mensajero: 20_000, forza: null } as Record<'mensajero' | 'forza', number | null>,
  /** Página oficial de Forza para consultar una guía. */
  rastreoForza: 'https://rastreo.forzadelivery.com/',
  /** Recargo sobre los productos al pagar contra entrega con Forza, en porcentaje. */
  recargoContraEntregaForza: 4,
  /** Tiempo aproximado de entrega, en días. */
  tiempos: {
    mensajero: 'Llega en 1 a 2 días.',
    forza: 'Llega unos 2 días después de enviarlo. Si se envía jueves o viernes, llega el lunes o martes.',
  },
  /** Forza publica un cobro contra entrega máximo de Q5,000 por envío. */
  maximoContraEntregaForza: 500_000,
} as const;

/** Descuento en toda la compra a partir de cierta cantidad de unidades. */
export const descuento = { desde: 4, porcentaje: 5 } as const;

/** Máximo de unidades de un mismo producto por pedido. */
export const maximoPorArticulo = 20;
