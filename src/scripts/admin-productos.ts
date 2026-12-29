import { enviar } from './admin-comun';

for (const b of document.querySelectorAll<HTMLButtonElement>('[data-mostrar]')) {
  b.addEventListener('click', async () => {
    b.disabled = true;
    if (await enviar('PATCH', '/admin/api/productos/', { slug: b.dataset.mostrar, activo: !b.dataset.activo })) location.assign('/admin/productos/');
    else b.disabled = false;
  });
}
