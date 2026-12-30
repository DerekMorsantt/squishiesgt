/** Enlace de recomendación (?de=código): se recuerda en este dispositivo hasta la primera compra. */
const CLAVE = 'squishiesgt:recomendado';
const DIAS = 60;

/** Guarda el código con el que llegó y lo quita de la dirección, para que no se comparta por accidente. */
export function guardarRecomendacion(): void {
  // La dirección con la que se abrió la página: el catálogo reescribe la suya al ordenar sus filtros.
  const abierta = performance.getEntriesByType('navigation')[0]?.name ?? location.href;
  const de = new URL(abierta).searchParams.get('de');
  if (de === null) return;
  if (/^[0-9a-f]{10}$/.test(de)) {
    try { localStorage.setItem(CLAVE, JSON.stringify({ de, hasta: Date.now() + DIAS * 86_400_000 })); } catch { /* navegación privada */ }
  }
  const u = new URL(location.href);
  u.searchParams.delete('de');
  history.replaceState(history.state, '', u);
}

export function recomendacion(): string | undefined {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as { de?: string; hasta?: number } | null;
    return d && Number(d.hasta) > Date.now() ? d.de : undefined;
  } catch { return undefined; }
}
export function olvidarRecomendacion(): void { try { localStorage.removeItem(CLAVE); } catch { /* navegación privada */ } }
