import { precio } from '@/shared/dinero';
import { camino, esperaTransferencia } from '@/shared/estados';
import { nombreEntrega, nombreEstado, nombrePago } from '@/shared/reglas';
import type { Pedido } from '@/shared/tipos';
import { direccionCompleta, enlaceWhatsApp, mensajeComprobante, mensajePedido } from '@/shared/whatsapp';
import { $, h } from './dom';
import { buscar } from './pedidos';

const raiz = $('[data-pedido]');
const consulta = new URLSearchParams(location.search);
void buscar(consulta.get('ref') ?? '', consulta.get('clave') ?? '').catch(() => undefined).then((pedido) => {
  $('[data-no-existe]', raiz).hidden = !!pedido;
  $('[data-existe]', raiz).hidden = !pedido;
  if (pedido) pintar(pedido);
});

function pintar(p: Pedido): void {
  const poner = (clave: string, texto: string) => {
    for (const el of raiz.querySelectorAll(`[data-${clave}]`)) el.textContent = texto;
  };
  poner('nombre', p.datos.nombre.split(' ')[0] ?? '');
  poner('referencia', p.referencia);
  poner('monto', precio(p.porConfirmar ? null : p.total));
  poner('subtotal', precio(p.lineas.some((l) => l.precio === null) ? null : p.subtotal));
  poner('envio', precio(p.envio));
  poner('entrega', nombreEntrega[p.entrega]);
  poner('direccion', direccionCompleta(p));
  $(`[data-${p.metodo}]`, raiz).hidden = p.metodo === 'transferencia' ? !esperaTransferencia(p) : !['recibido', 'preparando', 'enviado', 'en-transito'].includes(p.estado);
  $<HTMLAnchorElement>('[data-enviar-pedido]', raiz).href = enlaceWhatsApp(mensajePedido(p));
  $<HTMLAnchorElement>('[data-enviar-comprobante]', raiz).href = enlaceWhatsApp(mensajeComprobante(p));
  for (const el of raiz.querySelectorAll<HTMLElement>('[data-solo]')) el.hidden = el.dataset.solo !== p.entrega;
  poner('titulo-transferencia', nombrePago(p.metodo, p.entrega));
  for (const el of raiz.querySelectorAll<HTMLElement>('[data-por-confirmar]')) el.hidden = !p.porConfirmar;
  for (const el of raiz.querySelectorAll<HTMLElement>('[data-confirmado]')) el.hidden = p.porConfirmar;

  const pasos = camino(p);
  if (!pasos.includes(p.estado)) pasos.splice(1, Infinity, p.estado); // cancelado o devuelto
  $('[data-guia]', raiz).textContent = p.guia ? `Número de guía: ${p.guia}` : '';
  const aqui = pasos.indexOf(p.estado);
  $('[data-pasos]', raiz).replaceChildren(...pasos.map((e, i) =>
    h('li', { class: 'flex items-center gap-3 py-1.5', ...(i === aqui ? { 'aria-current': 'step' } : {}) },
      h('span', { class: `size-5 rounded-full border-2 border-noche ${i <= aqui ? 'bg-lima' : 'bg-white'}`, 'aria-hidden': 'true' }),
      h('span', { class: i === aqui ? 'font-titulo text-xl font-semibold' : 'text-tinta' }, nombreEstado[e]))));

  $('[data-lineas]', raiz).replaceChildren(...p.lineas.map((l) =>
    h('li', { class: 'flex items-center gap-3 py-3' },
      h('img', { src: l.imagen, alt: '', width: 64, height: 64, class: 'size-16 rounded-xl object-cover' }),
      h('span', { class: 'grow' }, h('strong', { class: 'font-semibold' }, [l.nombre, l.variante].filter(Boolean).join(', ')), ` × ${l.cantidad}`),
      h('span', { class: 'font-semibold' }, precio(l.precio === null ? null : l.precio * l.cantidad)))));
}
