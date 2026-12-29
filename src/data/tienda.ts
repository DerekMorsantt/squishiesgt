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
   * No cambiar a false hasta tener el servidor (fase de Cloudflare).
   */
  vistaPrevia: true,

  /** Pendiente: número con código de país, sin espacios. Ej. "50212345678". */
  whatsapp: '',
  /** Pendiente: enlaces completos. */
  instagram: '',
  facebook: '',
  tiktok: '',

  /** Pendiente: datos de la cuenta que recibe las transferencias. */
  cuenta: { banco: 'Banco Industrial', tipo: '', numero: '', titular: '' },
} as const;

/** Tarifas de EJEMPLO en centavos. Confirmar con Forza y con el mensajero. */
export const envios = {
  tarifas: { mensajero: 2500, forza: 3500 },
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
