import { enviar } from './admin-comun';
import { listo } from './dom';

for (const b of document.querySelectorAll<HTMLButtonElement>('[data-accion]')) {
  b.addEventListener('click', async () => {
    const { accion } = b.dataset;
    if (accion === 'eliminar' && !confirm('¿Eliminar esta opinión? No se puede deshacer.')) return;
    b.disabled = true;
    if (await enviar('POST', '/admin/api/opiniones/', { id: b.closest<HTMLElement>('[data-opinion]')?.dataset.opinion, accion })) location.reload();
    else b.disabled = false;
  });
}
listo();
