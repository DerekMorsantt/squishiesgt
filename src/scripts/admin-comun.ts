import { $ } from './dom';

export function mostrarError(texto: string): void {
  const p = $('[data-error]');
  p.textContent = texto;
  p.hidden = !texto;
  if (texto) p.scrollIntoView({ block: 'center' });
}

/** Envía un cambio al servidor. Devuelve null y muestra el motivo si falla. */
export async function enviar<T>(metodo: 'POST' | 'PATCH', url: string, datos: unknown): Promise<T | null> {
  mostrarError('');
  try {
    const formulario = datos instanceof FormData;
    const r = await fetch(url, { method: metodo, body: formulario ? datos : JSON.stringify(datos), ...(formulario ? {} : { headers: { 'Content-Type': 'application/json' } }) });
    const d = (await r.json().catch(() => ({}))) as { mensaje?: string };
    if (r.ok) return d as T;
    mostrarError(d.mensaje ?? 'Su sesión terminó. Recargue la página para entrar de nuevo.');
  } catch {
    mostrarError('No hay conexión, o su sesión terminó. Recargue la página e intente de nuevo.');
  }
  return null;
}

/** Los botones llegan deshabilitados y se habilitan cuando ya responden. */
export function listo(): void {
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-espera]')) b.disabled = false;
}

/** "25", "25.50" o "Q1,250" en centavos. null si no es un monto. */
export function aCentavos(texto: string): number | null {
  const limpio = texto.replace(/[Q\s,]/gi, '');
  return /^\d+(\.\d{1,2})?$/.test(limpio) ? Math.round(Number(limpio) * 100) : null;
}
