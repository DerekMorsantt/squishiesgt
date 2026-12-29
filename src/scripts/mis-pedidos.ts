import { precio } from '@/shared/dinero';
import { nombreEstado } from '@/shared/reglas';
import { ruta } from '@/shared/ruta';
import type { Pedido } from '@/shared/tipos';
import { $, h } from './dom';
import { misPedidos, muestraEstado } from './pedidos';

const raiz = $('[data-mis-pedidos]');
const fecha = (t: string) => new Date(t).toLocaleDateString('es-GT', { dateStyle: 'long', timeZone: 'America/Guatemala' });

function tarjeta(p: Pedido): HTMLElement {
  const unidades = p.lineas.reduce((t, l) => t + l.cantidad, 0);
  return h('li', { class: 'rounded-[2rem] border-2 border-lila-300 bg-white p-5 sm:p-6' },
    h('div', { class: 'flex flex-wrap items-baseline justify-between gap-x-4' },
      h('h2', { class: 'select-all text-2xl' }, p.referencia),
      h('p', { class: 'text-tinta' }, fecha(p.creado))),
    muestraEstado && h('p', { class: 'mt-1 font-semibold text-ciruela' }, nombreEstado[p.estado]),
    h('ul', { class: 'mt-3 flex flex-wrap gap-2' }, ...p.lineas.slice(0, 6).map((l) =>
      h('li', {}, h('img', { src: l.imagen, alt: [l.nombre, l.variante].filter(Boolean).join(', '), width: 64, height: 64, class: 'size-16 rounded-xl object-cover' })))),
    h('div', { class: 'mt-4 flex flex-wrap items-center justify-between gap-3' },
      h('p', {}, `${unidades} ${unidades === 1 ? 'producto' : 'productos'}. ${p.envio === null ? 'Total sin envío' : 'Total'}: `, h('strong', { class: 'font-titulo text-xl' }, precio(p.lineas.some((l) => l.precio === null) ? null : p.total))),
      h('a', { class: 'boton boton-claro', href: ruta(`/pedido/?ref=${encodeURIComponent(p.referencia)}&clave=${encodeURIComponent(p.claveUnica)}`), 'aria-label': `Ver el pedido ${p.referencia}` }, 'Ver pedido')));
}

void misPedidos().then((lista) => {
  $('[data-lista]', raiz).replaceChildren(...lista.map(tarjeta));
  $('[data-ninguno]', raiz).hidden = lista.length > 0;
}).catch(() => { $('[data-fallo]', raiz).hidden = false; });
