/**
 * Configuración de la tienda. Todo lo que dice "pendiente" debe
 * completarse con datos reales antes de vender.
 */
export const tienda = {
  nombre: 'Squishiesgt',
  descripcion:
    'Squishies en Guatemala, con entrega por mensajero en la ciudad y por Forza en los departamentos.',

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

  /** Pendiente: datos de la cuenta que recibe las transferencias. */
  cuenta: { banco: 'Banco Industrial', tipo: '', numero: '', titular: '' },
} as const;

/** Tarifas en centavos. null = varía según el destino y se confirma con el cliente. */
export const envios = {
  tarifas: { mensajero: 3000, forza: null } as Record<'mensajero' | 'forza', number | null>,
  /**
   * Municipios que atiende el mensajero, como "Departamento/Municipio".
   * Todo lo demás se envía por Forza.
   */
  cubreMensajero: ['Guatemala/Guatemala'],
  /** Forza publica un cobro contra entrega máximo de Q5,000 por envío. */
  maximoContraEntregaForza: 500_000,
} as const;

/** Máximo de unidades de un mismo producto por pedido. */
export const maximoPorArticulo = 20;
