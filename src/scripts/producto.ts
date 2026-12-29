import { barraSuave, opcionDe } from './barra';
import { $, h } from './dom';

const foto = $<HTMLImageElement>('[data-foto]');
const galeria = $('[data-galeria]');
const compra = $('[data-compra]');
const cantidad = $<HTMLInputElement>('[data-cantidad]', compra);
const boton = $<HTMLButtonElement>('[data-agregar]', compra);

function fotos(lista: string[]): void {
  foto.src = lista[0] ?? '';
  galeria.hidden = lista.length < 2;
  galeria.replaceChildren(...lista.map((src, i) =>
    h('button', { type: 'button', class: 'size-18 overflow-hidden rounded-2xl border-2 border-noche/20', 'aria-label': `Ver foto ${i + 1}`, click: () => { foto.src = src; } },
      h('img', { src, alt: '', class: 'size-full object-cover' }))));
}

for (const r of document.querySelectorAll<HTMLInputElement>('input[name="variante"]')) {
  r.addEventListener('change', () => {
    const existencias = Number(r.dataset.existencias);
    $('p[data-precio]').textContent = r.dataset.precio ?? '';
    $('p[data-antes]').hidden = !r.dataset.antes;
    $('p[data-antes] s').textContent = r.dataset.antes ?? '';
    $('[data-existencia]').textContent = r.dataset.texto ?? '';
    boton.dataset.agregar = r.value;
    cantidad.disabled = existencias < 1;
    if (existencias < 1) boton.removeAttribute('data-espera');
    if (!boton.hasAttribute('data-espera')) boton.disabled = existencias < 1;
    boton.textContent = existencias < 1 ? 'Agotado' : 'Agregar al carrito';
    const informacion = document.querySelector<HTMLAnchorElement>('[data-mas-informacion]');
    if (informacion) informacion.href = r.dataset.informacion ?? '';
    const avisar = document.querySelector<HTMLAnchorElement>('[data-avisar]');
    if (avisar) { avisar.href = r.dataset.avisame ?? ''; avisar.hidden = existencias > 0; }
    cantidad.max = String(Math.max(1, Math.min(existencias, 20)));
    cantidad.value = '1';
    fotos((r.dataset.fotos ?? '').split('|'));
  });
}
// Caja sorpresa: la barra elige el monto.
const barra = document.querySelector<HTMLInputElement>('[data-monto]');
if (barra) {
  const montos = [...document.querySelectorAll<HTMLInputElement>('input[name="variante"]')];
  const mostrar = () => { barra.setAttribute('aria-valuetext', montos[opcionDe(barra)]?.dataset.precio ?? ''); };
  barra.value = String(Math.max(0, montos.findIndex((m) => m.checked)));
  barraSuave(barra, (n) => {
    const elegido = montos[n];
    if (!elegido) return;
    elegido.checked = true;
    elegido.dispatchEvent(new Event('change'));
    mostrar();
  });
  mostrar();
}
// El navegador puede recordar otra opción al volver atrás.
document.querySelector<HTMLInputElement>('input[name="variante"]:checked')?.dispatchEvent(new Event('change'));

cantidad.addEventListener('change', () => {
  cantidad.value = String(Math.min(Number(cantidad.max), Math.max(1, Math.trunc(Number(cantidad.value)) || 1)));
});
if (!document.querySelector('input[name="variante"]')) fotos((compra.dataset.fotos ?? '').split('|'));
