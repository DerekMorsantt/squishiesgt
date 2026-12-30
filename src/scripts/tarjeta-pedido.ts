import { precio } from '@/shared/dinero';
import { nombreEstado } from '@/shared/reglas';
import { ruta } from '@/shared/ruta';
import type { Pedido } from '@/shared/tipos';
import { h } from './dom';
import { muestraEstado } from './pedidos';

const fecha = (t: string) => new Date(t).toLocaleDateString('es-GT', { dateStyle: 'long', timeZone: 'America/Guatemala' });

export function tarjeta(p: Pedido, titulo: 'h2' | 'h3' = 'h2'): HTMLElement {
  const unidades = p.lineas.reduce((t, l) => t + l.cantidad, 0);
  return h('li', { class: 'rounded-[2rem] border-2 border-lila-300 bg-white p-5 sm:p-6' },
    h('div', { class: 'flex flex-wrap items-baseline justify-between gap-x-4' },
      h(titulo, { class: 'select-all text-2xl' }, p.referencia),
      h('p', { class: 'text-tinta' }, fecha(p.creado))),
    muestraEstado && h('p', { class: 'mt-1 font-semibold text-ciruela' }, nombreEstado[p.estado]),
    h('ul', { class: 'mt-3 flex flex-wrap gap-2' }, ...p.lineas.slice(0, 6).map((l) =>
      h('li', {}, h('img', { src: l.imagen, alt: [l.nombre, l.variante].filter(Boolean).join(', '), width: 64, height: 64, class: 'size-16 rounded-xl object-cover' })))),
    h('div', { class: 'mt-4 flex flex-wrap items-center justify-between gap-3' },
      h('p', {}, `${unidades} ${unidades === 1 ? 'producto' : 'productos'}. ${p.envio === null ? 'Total sin envío' : 'Total'}: `, h('strong', { class: 'font-titulo text-xl' }, precio(p.lineas.some((l) => l.precio === null) ? null : p.total))),
      h('a', { class: 'boton boton-claro', href: ruta(`/pedido/?ref=${encodeURIComponent(p.referencia)}&clave=${encodeURIComponent(p.claveUnica)}`), 'aria-label': `Ver el pedido ${p.referencia}` }, 'Ver pedido')));
}
