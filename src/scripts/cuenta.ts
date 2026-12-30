/** Cuenta del cliente. Quien no la tenga compra igual: nada de esto es obligatorio. */
import type { DatosCuenta } from '@/shared/cuenta';
import { cantidadPuntos } from '@/shared/puntos';
import { $ } from './dom';

const sinConexion = 'No hay conexión. Revisa tu internet e intenta de nuevo.';
let pedida: Promise<DatosCuenta | null> | undefined;

/** La cuenta con la sesión abierta en este navegador, o null. */
export function miCuenta(): Promise<DatosCuenta | null> {
  if (import.meta.env.PUBLIC_SERVIDOR !== '1') return Promise.resolve(null);
  pedida ??= fetch('/api/cuenta/').then(async (r) => {
    if (!r.ok) throw new Error('cuenta');
    return ((await r.json()) as { cuenta: DatosCuenta | null }).cuenta;
  }).catch((e: unknown) => { pedida = undefined; throw e; });
  return pedida;
}

/** Devuelve el motivo si algo falla. */
export async function enviarCuenta<T = unknown>(datos: Record<string, unknown>, url = '/api/cuenta/'): Promise<{ ok: true; datos: T } | { ok: false; mensaje: string }> {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });
    const d = (await r.json().catch(() => ({}))) as { mensaje?: string };
    return r.ok ? { ok: true, datos: d as T } : { ok: false, mensaje: d.mensaje ?? 'Tuvimos un problema. Intenta de nuevo en un momento.' };
  } catch { return { ok: false, mensaje: sinConexion }; }
}

/** Muestra la parte de quien ya entró o la de quien no. */
export function pintarCuenta(raiz: HTMLElement, c: DatosCuenta | null): void {
  $('[data-visitante]', raiz).hidden = !!c;
  $('[data-conectado]', raiz).hidden = !c;
  if (!c) return;
  for (const img of [$<HTMLImageElement>('[data-mi-foto]', raiz), ...document.querySelectorAll<HTMLImageElement>('[data-foto-menu]')]) img.src = `/zoe/${c.foto}.webp`;
  $('[data-mi-nombre]', raiz).textContent = c.nombre ? `, ${c.nombre}` : '';
  $('[data-mis-puntos]', raiz).textContent = cantidadPuntos(c.puntos);
}
