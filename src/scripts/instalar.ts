/** Botón «Descargar app». Android abre su ventana de instalación; donde no se puede, se muestran los pasos. */
import { dentroDeApp, iphone } from './dispositivo';
import { $ } from './dom';

interface Invitacion extends Event { prompt(): Promise<unknown> }

const recuadro = $<HTMLDialogElement>('[data-instalar-pasos]');
const botones = document.querySelectorAll<HTMLButtonElement>('[data-instalar]');
let invitacion: Invitacion | null = null;

// El navegador ofrece la instalación cuando quiere y una sola vez: se guarda para usarla con el botón.
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invitacion = e as Invitacion; });
window.addEventListener('appinstalled', () => {
  invitacion = null;
  recuadro.close();
  for (const el of document.querySelectorAll<HTMLElement>('.solo-telefono')) el.hidden = true;
});

const mostrarPasos = () => {
  const caso = dentroDeApp ? 'red' : iphone ? 'iphone' : 'android';
  for (const el of recuadro.querySelectorAll<HTMLElement>('[data-pasos]')) el.hidden = el.dataset.pasos !== caso;
  recuadro.showModal();
};
for (const b of botones) {
  b.disabled = false;
  b.addEventListener('click', () => {
    const i = invitacion;
    invitacion = null;
    if (i) i.prompt().catch(mostrarPasos);
    else mostrarPasos();
  });
}
$('[data-cerrar-instalar]', recuadro).addEventListener('click', () => recuadro.close());
recuadro.addEventListener('click', (e) => { if (e.target === recuadro) recuadro.close(); });
