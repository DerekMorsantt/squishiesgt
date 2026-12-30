/** Comprobación de que quien envía es una persona (Cloudflare Turnstile). Casi siempre es invisible. */
interface Opciones {
  sitekey: string; action: string; language: string; size: string; appearance: string;
  callback: (pase: string) => void; 'error-callback': () => void; 'timeout-callback': () => void; 'before-interactive-callback': () => void;
}
interface Turnstile { render: (caja: HTMLElement, o: Opciones) => string | undefined; remove: (id: string) => void }
const pagina = window as unknown as { turnstile?: Turnstile };

/** Llave pública: no es un secreto. */
const LLAVE = '0x4AAAAAAHHGwqpI5EuTYXWM';
export const sinPase = 'No pudimos comprobar que eres una persona. Recarga la página o, si usas un bloqueador, desactívalo. También puedes escribirnos por WhatsApp.';

let carga: Promise<Turnstile> | undefined;
/** Trae el comprobador. Conviene llamarlo antes de enviar, para no hacer esperar. */
export function preparar(): Promise<Turnstile> {
  carga ??= new Promise<Turnstile>((si, no) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.onload = () => { if (pagina.turnstile) si(pagina.turnstile); else no(new Error('robot')); };
    s.onerror = () => { s.remove(); no(new Error('robot')); };
    document.head.append(s);
  }).catch((e: unknown) => { carga = undefined; throw e; });
  return carga;
}

/** Un pase nuevo para un solo envío, o null si no se pudo comprobar. */
export async function pase(accion: 'pedido' | 'opinion' | 'cuenta', caja: HTMLElement): Promise<string | null> {
  let t: Turnstile;
  try { t = await preparar(); } catch { return null; }
  let id: string | undefined;
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const r = await new Promise<string | null>((si) => {
    reloj = setTimeout(() => si(null), 20_000);
    id = t.render(caja, {
      sitekey: LLAVE, action: accion, language: 'es', size: 'flexible', appearance: 'interaction-only',
      callback: si, 'error-callback': () => si(null), 'timeout-callback': () => si(null),
      // Si pide marcar la casilla, se espera a la persona.
      'before-interactive-callback': () => { clearTimeout(reloj); caja.scrollIntoView({ block: 'center' }); },
    });
  });
  clearTimeout(reloj);
  if (id) t.remove(id);
  return r;
}
