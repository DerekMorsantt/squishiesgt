type Props = Record<string, string | number | boolean | EventListener>;

/** Crea elementos sin pasar nunca por innerHTML. */
export function h<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K, props: Props = {}, ...hijos: (Node | string | null | false)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(props)) {
    if (typeof v === 'function') el.addEventListener(k, v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false) el.setAttribute(k, String(v));
  }
  el.append(...hijos.filter((x): x is Node | string => x !== null && x !== false));
  return el;
}

export const $ = <T extends Element = HTMLElement>(selector: string, dentro: ParentNode = document): T => {
  const el = dentro.querySelector<T>(selector);
  if (!el) throw new Error(`Falta ${selector}`);
  return el;
};

/** Los botones llegan deshabilitados y se habilitan cuando ya responden. */
export function listo(): void {
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-espera]')) {
    b.disabled = false;
    b.removeAttribute('data-espera');
  }
}
