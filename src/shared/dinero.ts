/** Muestra centavos como quetzales: 4500 → "Q45", 4550 → "Q45.50". */
export function quetzales(centavos: number): string {
  const entero = centavos % 100 === 0;
  return `Q${(centavos / 100).toLocaleString('en-US', {
    minimumFractionDigits: entero ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Para los renglones del cobro: los descuentos llevan signo menos. */
export const textoMonto = (clave: string, centavos: number | null) =>
  clave === 'envio' ? textoEnvio(centavos) : centavos !== null && centavos < 0 ? `−${quetzales(-centavos)}` : precio(centavos);

export const textoEnvio = (centavos: number | null) => (centavos === 0 ? 'Gratis' : precio(centavos));

/** null significa que la tienda todavía debe confirmar el monto. */
export const precio = (centavos: number | null) => (centavos === null ? 'Por confirmar' : quetzales(centavos));
