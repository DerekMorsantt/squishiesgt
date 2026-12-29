import { descuento, envios } from '@/data/tienda';
import { cotizar, maximoDe } from '@/shared/reglas';
import { precio, quetzales } from '@/shared/dinero';
import { ruta } from '@/shared/ruta';
import type { Articulo, LineaPedido } from '@/shared/tipos';
import { agregar, catalogo, fijar, guardar, leer, quitar } from './carrito';
import { $, h, listo } from './dom';
import './favoritos';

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
      l.preventa ? h('p', { class: 'text-sm text-tinta' }, `Preventa, llega: ${l.preventa}`) : null,
      h('div', { class: 'mt-1 flex items-center justify-between' },
        h('div', { class: 'flex items-center rounded-full border-2 border-noche/20 bg-white' },
          boton('−', `Quitar una unidad de ${titulo}`, () => fijar(l.id, l.cantidad - 1), l.cantidad <= 1),
          h('span', { class: 'min-w-6 text-center font-semibold' }, String(l.cantidad)),
          boton('+', `Agregar una unidad de ${titulo}`, () => fijar(l.id, l.cantidad + 1), l.cantidad >= maximo)),
        h('button', { type: 'button', class: 'min-h-11 px-2 text-sm font-semibold underline underline-offset-4 hover:text-alerta', 'aria-label': `Eliminar ${titulo}`, click: () => quitar(l.id) }, 'Eliminar'))));
};

const sugerencias = $('[data-sugerencias]', cajon);

/** Hasta dos productos disponibles que se parecen a lo que ya lleva. */
function sugerir(lineas: LineaPedido[], articulos: Map<string, Articulo>): void {
  const suyos = lineas.flatMap((l) => articulos.get(l.id) ?? []);
  const vistos = new Set(suyos.map((a) => a.slug));
  const parecido = (a: Articulo) => suyos.reduce((t, s) => t + Number(s.categoria === a.categoria) + (a.tipos ?? []).filter((x) => s.tipos?.includes(x)).length, 0);
  const lista = [...articulos.values()]
    .filter((a) => a.existencias > 0 && a.precio !== null && !vistos.has(a.slug) && vistos.add(a.slug))
    .sort((a, b) => parecido(b) - parecido(a)).slice(0, 2);
  sugerencias.hidden = lineas.length === 0 || lista.length === 0;
  $('ul', sugerencias).replaceChildren(...lista.map((a) => {
    const titulo = [a.nombre, a.variante].filter(Boolean).join(', ');
    return h('li', { class: 'flex items-center gap-3' },
      h('img', { src: a.imagen, alt: '', width: 56, height: 56, class: 'size-14 rounded-xl object-cover' }),
      h('div', { class: 'min-w-0 grow' }, h('a', { href: ruta(`/producto/${a.slug}/`), class: 'font-semibold leading-tight hover:underline' }, titulo), h('p', { class: 'text-sm text-tinta' }, precio(a.precio))),
      h('button', { type: 'button', class: 'boton boton-claro min-h-11! px-4!', 'data-agregar': a.id, 'aria-label': `Agregar ${titulo} al carrito` }, 'Agregar'));
  }));
}

function envioGratis(subtotal: number): void {
  const desde = envios.gratisDesde.mensajero;
  const caja = $('[data-gratis]', cajon);
  caja.hidden = desde === null;
  if (desde === null) return;
  $('[data-gratis-texto]', caja).textContent = subtotal > desde ? 'Su envío es gratis en el departamento de Guatemala.'
    : subtotal === desde ? 'Con un producto más, su envío es gratis en el departamento de Guatemala.'
    : `Le faltan más de ${quetzales(desde - subtotal)} para el envío gratis en el departamento de Guatemala.`;
  $('[data-gratis-barra]', caja).style.width = `${Math.min(100, (subtotal / desde) * 100)}%`;
}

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
    sugerir(c.lineas, articulos);
    envioGratis(c.subtotal);
    $('[data-subtotal]', cajon).textContent = c.faltanPrecios ? precio(null) : quetzales(c.subtotal - c.descuento);
    $('[data-subtotal-texto]', cajon).textContent = c.descuento ? 'Total sin envío' : 'Subtotal';
    $('[data-con-descuento]', cajon).hidden = !c.descuento;
    $('[data-antes-descuento]', cajon).textContent = quetzales(c.subtotal);
    $('[data-monto-descuento]', cajon).textContent = `−${quetzales(c.descuento)}`;
    const faltan = descuento.desde - c.lineas.reduce((t, l) => t + l.cantidad, 0);
    $('[data-promocion]', cajon).textContent = faltan > 0 ? `Agregue ${faltan} ${faltan === 1 ? 'squishy' : 'squishies'} más y obtenga ${descuento.porcentaje} % de descuento en su compra.` : `Ya tiene ${descuento.porcentaje} % de descuento en su compra.`;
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
    const pedidas = Number(el.closest('[data-compra]')?.querySelector<HTMLInputElement>('[data-cantidad]')?.value) || 1;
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
