import { $ } from './dom';

const recuadro = $<HTMLDialogElement>('[data-compartir-tienda]');
const enlace = $<HTMLInputElement>('[data-enlace-tienda]', recuadro);
const aviso = $('[data-aviso-compartir]', recuadro);

for (const b of document.querySelectorAll<HTMLButtonElement>('[data-abrir-compartir]')) {
  b.disabled = false;
  b.addEventListener('click', () => { aviso.textContent = ''; recuadro.showModal(); });
}
$('[data-cerrar-compartir]', recuadro).addEventListener('click', () => recuadro.close());
recuadro.addEventListener('click', (e) => { if (e.target === recuadro) recuadro.close(); });
$('[data-copiar-enlace]', recuadro).addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(enlace.value);
    aviso.textContent = 'Enlace copiado.';
  } catch {
    enlace.select();
    aviso.textContent = aviso.dataset.manual ?? '';
  }
});
