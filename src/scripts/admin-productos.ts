import { enviar } from './admin-comun';
import { listo } from './dom';

for (const b of document.querySelectorAll<HTMLButtonElement>('[data-mostrar]')) {
  b.addEventListener('click', async () => {
    b.disabled = true;
    if (await enviar('PATCH', '/admin/api/productos/', { slug: b.dataset.mostrar, activo: !b.dataset.activo })) location.assign('/admin/productos/');
    else b.disabled = false;
  });
}

for (const f of document.querySelectorAll<HTMLFormElement>('[data-venta]')) {
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const boton = f.querySelector('button')!;
    const d = new FormData(f);
    boton.disabled = true;
    if (await enviar('POST', '/admin/api/ventas/', { id: d.get('id'), cantidad: Number(d.get('cantidad')), paraCaja: d.has('caja') })) location.assign('/admin/productos/?vendido');
    else boton.disabled = false;
  });
}

listo();
