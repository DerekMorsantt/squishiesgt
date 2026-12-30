import { enviarCuenta } from './cuenta';
import { $, listo } from './dom';

const raiz = document.querySelector<HTMLElement>('[data-entrar]');
if (raiz) {
  const pasoCorreo = $<HTMLFormElement>('[data-paso-correo]', raiz);
  const pasoCodigo = $<HTMLFormElement>('[data-paso-codigo]', raiz);
  const correo = $<HTMLInputElement>('[name="correo"]', raiz);
  const codigo = $<HTMLInputElement>('[name="codigo"]', raiz);
  const error = $('[data-error-cuenta]', raiz);
  const decir = (t: string) => { error.textContent = t; error.hidden = !t; };
  const paso = (deCodigo: boolean) => { pasoCorreo.hidden = deCodigo; pasoCodigo.hidden = !deCodigo; (deCodigo ? codigo : correo).focus(); };
  const ocupado = async (f: HTMLFormElement, hacer: () => Promise<void>) => {
    const b = $<HTMLButtonElement>('[type="submit"]', f);
    if (b.disabled) return;
    b.disabled = true;
    decir('');
    try { await hacer(); } finally { b.disabled = false; }
  };
  // Adelanta la comprobación contra robots cuando la persona empieza a escribir.
  correo.addEventListener('focus', () => { void import('./robot').then((m) => m.preparar()).catch(() => {}); }, { once: true });

  pasoCorreo.addEventListener('submit', (e) => {
    e.preventDefault();
    void ocupado(pasoCorreo, async () => {
      if (!correo.value.trim() || !correo.checkValidity()) { decir('Revisa el correo; parece incompleto.'); correo.focus(); return; }
      const { pase, sinPase } = await import('./robot');
      const robot = await pase('cuenta', $('[data-robot]', raiz));
      if (!robot) { decir(sinPase); return; }
      const r = await enviarCuenta({ accion: 'codigo', correo: correo.value, robot });
      if (!r.ok) { decir(r.mensaje); return; }
      $('[data-destino]', raiz).textContent = correo.value.trim();
      codigo.value = '';
      paso(true);
    });
  });

  pasoCodigo.addEventListener('submit', (e) => {
    e.preventDefault();
    void ocupado(pasoCodigo, async () => {
      const r = await enviarCuenta({ accion: 'entrar', correo: correo.value, codigo: codigo.value, avisos: $<HTMLInputElement>('[name="avisos"]', pasoCorreo).checked });
      if (!r.ok) { decir(r.mensaje); codigo.select(); return; }
      location.assign(new URLSearchParams(location.search).get('volver') === 'compra' ? '/checkout/' : '/cuenta/');
    });
  });
  codigo.addEventListener('input', () => { if (/^\d{6}$/.test(codigo.value)) pasoCodigo.requestSubmit(); });
  $('[data-otro-correo]', raiz).addEventListener('click', () => { decir(''); paso(false); });
  listo();
}
