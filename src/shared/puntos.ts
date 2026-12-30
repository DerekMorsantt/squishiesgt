/** Puntos de la cuenta. Pagan todos los productos de un pedido o ninguno: nunca son un descuento parcial. */
export const puntos = {
  /** Puntos que se ganan por cada quetzal en productos. */
  porQuetzal: 1,
  /** Si los productos pagados pasan de este monto, en centavos, los puntos se multiplican por `extra`. Con 1 no hay multiplicador ni se anuncia. */
  extraDesde: 25_000,
  extra: 1.25 as number,
  /** Puntos que cuesta cada quetzal al canjear. */
  canjePorQuetzal: 20,
  /** Los que gana quien recomienda, cuando su amigo recibe la primera compra. */
  porRecomendar: 100,
} as const;

/** Los que se ganan al recibir un pedido, sin contar el envío. */
export const puntosGanados = (p: { subtotal: number; descuento: number; canje: number }): number => {
  const pagado = p.subtotal - p.descuento;
  return p.canje > 0 ? 0 : Math.floor((pagado * puntos.porQuetzal * (pagado > puntos.extraDesde ? puntos.extra : 1)) / 100);
};

/** Los que hacen falta para llevarse gratis productos por ese monto, en centavos. */
export const puntosNecesarios = (centavos: number): number => Math.ceil((centavos * puntos.canjePorQuetzal) / 100);

export const cantidadPuntos = (n: number): string => `${n.toLocaleString('en-US')} ${n === 1 ? 'punto' : 'puntos'}`;
