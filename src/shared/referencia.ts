const letras = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin 0/O ni 1/I/L

export function nuevaReferencia(): string {
  const azar = crypto.getRandomValues(new Uint8Array(6));
  return `SQ-${[...azar].map((n) => letras[n % letras.length]).join('')}`;
}
