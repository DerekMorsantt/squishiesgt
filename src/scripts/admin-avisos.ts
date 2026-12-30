import { enviar, mostrarError } from './admin-comun';
import { $, listo } from './dom';

const form = $<HTMLFormElement>('[data-aviso]');
const avance = $('[data-avance]');
const botones = document.querySelectorAll<HTMLButtonElement>('main button');
const URL_AVISOS = '/admin/api/avisos/';
interface Avance { telefonos: number; correos: number; detenido?: string }

/** Pide al servidor la siguiente parte hasta que no falte nadie. */
async function continuar(id: number): Promise<void> {
  let antes = Infinity;
  for (;;) {
    const r = await enviar<Avance>('POST', URL_AVISOS, { id });
    if (!r) { avance.textContent = 'El envío quedó a medias. Recargue la página para continuarlo.'; return; }
    const faltan = r.telefonos + r.correos;
    if (!faltan) { avance.textContent = 'Aviso enviado.'; return; }
    avance.textContent = `Enviando. Faltan ${faltan}.`;
    if (faltan >= antes || (r.detenido && !r.telefonos)) {
      avance.textContent = `Faltan ${faltan} por enviar. Recargue la página para continuar.`;
      if (r.detenido) mostrarError(r.detenido);
      return;
    }
    antes = faltan;
  }
}
const ocupar = async (hacer: () => Promise<void>) => {
  for (const b of botones) b.disabled = true;
  try { await hacer(); } finally { for (const b of botones) b.disabled = false; }
};

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const d = new FormData(form);
  const productos = d.getAll('productos');
  if (productos.length > 6) { mostrarError('Elija hasta 6 productos para el correo.'); return; }
  if (!confirm('¿Enviar este aviso a todas las personas suscritas? No se puede deshacer.')) return;
  void ocupar(async () => {
    const r = await enviar<{ id: number }>('POST', URL_AVISOS, { titulo: d.get('titulo'), texto: d.get('texto'), productos });
    if (r) await continuar(r.id);
  });
});
const pendiente = document.querySelector<HTMLButtonElement>('[data-continuar]');
pendiente?.addEventListener('click', () => void ocupar(() => continuar(Number(pendiente.dataset.continuar))));
listo();
