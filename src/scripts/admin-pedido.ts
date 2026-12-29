import { $, listo } from './dom';
import { aCentavos, enviar, mostrarError } from './admin-comun';

const ref = $('[data-pedido]').dataset.pedido;
const url = `/admin/api/pedidos/${ref}/`;

for (const b of document.querySelectorAll<HTMLButtonElement>('[data-estado]')) {
  b.addEventListener('click', async () => {
    const nuevo = b.dataset.estado;
    if (nuevo === 'cancelado' && !confirm(`¿Cancelar el pedido ${ref}? Esta acción no se puede deshacer.`)) return;
    if (nuevo === 'devuelto' && !confirm(`¿Registrar la devolución del pedido ${ref}?`)) return;
    b.disabled = true;
    if (await enviar('POST', url, { estado: nuevo })) location.reload();
    else b.disabled = false;
  });
}

const form = $<HTMLFormElement>('[data-envio]');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const d = new FormData(form);
  const escrito = String(d.get('envio')).trim();
  const envio = aCentavos(escrito);
  if (envio === null && (escrito || !form.hasAttribute('data-opcional'))) { mostrarError('Escriba el costo del envío en quetzales. Por ejemplo: 35.'); return; }
  if (await enviar('POST', url, { envio, guia: d.get('guia') ?? '' })) location.reload();
});
listo();
