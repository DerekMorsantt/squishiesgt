import { cotizar, maximoDe } from '@/shared/reglas';
import { precio, quetzales } from '@/shared/dinero';
import { ruta } from '@/shared/ruta';
import type { LineaPedido } from '@/shared/tipos';
import { agregar, catalogo, fijar, guardar, leer, quitar } from './carrito';
import { $, h, listo } from './dom';

const cajon = $<HTMLDialogElement>('#carrito');
const lista = $('[data-lineas]', cajon);
const pie = $('[data-pie]', cajon);
const vacio = $('[data-vacio]', cajon);
const avisos = $('[data-avisos]', cajon);
const estado = $('#estado');

const boton = (texto: string, etiqueta: string, clic: () => void, inactivo = false) =>
  h('button', { type: 'button', class: 'grid size-11 place-items-center rounded-full font-titulo text-xl hover:bg-lila-100 disabled:opacity-35', 'aria-label': etiqueta, 'data-foco': etiqueta, disabled: inactivo, click: clic }, texto);

const fila = (l: LineaPedido, maximo: number, href: string) => {
  const titulo = [l.nombre, l.variante].filter(Boolean).join(', ');
  return h('li', { class: 'flex gap-3 border-b-2 border-lila-100 py-4' },
    h('a', { href, tabindex: '-1', 'aria-hidden': 'true', class: 'grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl' },
      h('img', { src: l.imagen, alt: '', width: 80, height: 80, class: 'size-full object-cover' })),
    h('div', { class: 'min-w-0 grow' },
      h('div', { class: 'flex justify-between gap-2' },
        h('a', { href, class: 'font-titulo text-lg font-medium leading-tight hover:underline' }, titulo),
        h('strong', { class: 'font-titulo text-lg' }, l.precio === null ? '' : quetzales(l.precio * l.cantidad))),
      h('p', { class: 'text-sm text-tinta' }, l.precio === null ? 'Precio por confirmar' : `${quetzales(l.precio)} cada uno`),
      h('div', { class: 'mt-1 flex items-center justify-between' },
        h('div', { class: 'flex items-center rounded-full border-2 border-noche/20 bg-white' },
          boton('−', `Quitar una unidad de ${titulo}`, () => fijar(l.id, l.cantidad - 1), l.cantidad <= 1),
          h('span', { class: 'min-w-6 text-center font-semibold' }, String(l.cantidad)),
          boton('+', `Agregar una unidad de ${titulo}`, () => fijar(l.id, l.cantidad + 1), l.cantidad >= maximo)),
        h('button', { type: 'button', class: 'min-h-11 px-2 text-sm font-semibold underline underline-offset-4 hover:text-alerta', 'aria-label': `Eliminar ${titulo}`, click: () => quitar(l.id) }, 'Eliminar'))));
};

async function pintar(): Promise<void> {
  const guardadas = leer();
  const unidades = guardadas.reduce((t, l) => t + l.cantidad, 0);
  for (const c of document.querySelectorAll<HTMLElement>('[data-unidades]')) {
    c.textContent = String(unidades);
    c.hidden = unidades === 0;
  }
  if (!cajon.open) return;
  try {
    const articulos = await catalogo();
    const c = cotizar(guardadas, articulos, null);
    if (c.avisos.length) {
      avisos.textContent = c.avisos.join(' ');
      avisos.hidden = false;
      guardar(c.lineas);
      return;
    }
    const foco = (document.activeElement as HTMLElement | null)?.dataset.foco;
    lista.replaceChildren(...c.lineas.map((l) => {
      const a = articulos.get(l.id)!;
      return fila(l, maximoDe(a, c.lineas, articulos), ruta(`/producto/${a.slug}/`));
    }));
    if (foco) [...lista.querySelectorAll<HTMLElement>('[data-foco]')].find((b) => b.dataset.foco === foco)?.focus();
    $('[data-subtotal]', cajon).textContent = c.faltanPrecios ? precio(null) : quetzales(c.subtotal);
    pie.hidden = c.lineas.length === 0;
    vacio.hidden = c.lineas.length > 0;
  } catch {
    avisos.textContent = 'No pudimos cargar el carrito. Revise su conexión y vuelva a abrirlo.';
    avisos.hidden = false;
  }
}

function abrir(): void {
  avisos.hidden = true;
  if (!cajon.open) cajon.showModal();
  void pintar();
}

window.addEventListener('carrito', () => void pintar());
window.addEventListener('storage', () => void pintar());
window.addEventListener('pageshow', () => void pintar());

document.addEventListener('click', (e) => {
  const el = e.target as Element;
  if (el.closest('[data-abrir-carrito]')) return abrir();
  if (el === cajon || el.closest('[data-cerrar-carrito]')) return cajon.close();
  const id = el.closest<HTMLElement>('[data-agregar]')?.dataset.agregar;
  if (!id) return;
  void catalogo().then((articulos) => {
    const a = articulos.get(id);
    const antes = leer().find((l) => l.id === id)?.cantidad ?? 0;
    const maximo = a ? maximoDe(a, leer(), articulos) : 0;
    const pedidas = Number(document.querySelector<HTMLInputElement>('[data-cantidad]')?.value) || 1;
    const nuevas = Math.min(pedidas, maximo - antes);
    if (nuevas < 1) {
      abrir();
      avisos.textContent = 'Ya tiene en el carrito todas las unidades disponibles.';
      avisos.hidden = false;
      return;
    }
    agregar(id, nuevas);
    estado.textContent = `${a?.nombre ?? 'Producto'} se agregó al carrito.`;
    if (el.closest('[data-abre]')) abrir();
    else for (const c of document.querySelectorAll('[data-unidades]')) {
      c.classList.remove('rebote');
      requestAnimationFrame(() => c.classList.add('rebote'));
    }
  }).catch(() => { estado.textContent = 'No pudimos agregarlo. Revise su conexión.'; });
});

// Con el catálogo ya pedido, agregar es inmediato aunque el cliente cambie de página enseguida.
if (document.querySelector('[data-agregar]')) void catalogo().catch(() => {});
listo();
