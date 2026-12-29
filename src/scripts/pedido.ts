import { precio, textoMonto } from '@/shared/dinero';
import { camino, esperaTransferencia } from '@/shared/estados';
import { textoHorario } from '@/shared/horario';
import { tiempoEntrega } from '@/shared/llegada';
import { desglose, envioAparte, nombreEntrega, nombreEstado, nombrePago, pagaAntes } from '@/shared/reglas';
import type { Pedido } from '@/shared/tipos';
import { direccionCompleta, enlaceWhatsApp, mensajeComprobante, mensajePedido, mensajeTotal } from '@/shared/whatsapp';
import { $, h } from './dom';
import { buscar } from './pedidos';

const raiz = $('[data-pedido]');
const consulta = new URLSearchParams(location.search);
void buscar(consulta.get('ref') ?? '', consulta.get('clave') ?? '').then((pedido) => {
  $('[data-no-existe]', raiz).hidden = !!pedido;
  $('[data-existe]', raiz).hidden = !pedido;
  if (pedido) pintar(pedido);
}).catch(() => { $('[data-fallo]', raiz).hidden = false; });

function pintar(p: Pedido): void {
  const poner = (clave: string, texto: string) => {
    for (const el of raiz.querySelectorAll(`[data-${clave}]`)) el.textContent = texto;
  };
  poner('nombre', p.datos.nombre.split(' ')[0] ?? '');
  poner('referencia', p.referencia);
  poner('monto', precio(p.porConfirmar ? null : p.total));
  const faltan = p.lineas.some((l) => l.precio === null);
  $('[data-cobro]', raiz).replaceChildren(...desglose(p).map((x) =>
    h('div', { class: `flex justify-between gap-4${x.clave === 'total' ? ' font-titulo text-2xl font-semibold' : ''}` },
      h('dt', {}, x.texto), h('dd', { class: 'whitespace-nowrap', [`data-${x.clave}`]: true }, faltan && ['subtotal', 'total'].includes(x.clave) ? precio(null) : textoMonto(x.monto)))));
  poner('horario', textoHorario(p.datos.horario).replace(/^D/, 'd').replace(/\.$/, ''));
  $('[data-con-horario]', raiz).hidden = !p.datos.horario;
  poner('tiempo', ['entregado', 'cancelado', 'devuelto'].includes(p.estado) ? '' : tiempoEntrega(p.entrega, new Date(p.creado)));
  poner('entrega', nombreEntrega[p.entrega]);
  poner('direccion', direccionCompleta(p));
  $(`[data-${p.metodo}]`, raiz).hidden = p.metodo === 'transferencia' ? !esperaTransferencia(p) : !['recibido', 'preparando', 'enviado', 'en-transito'].includes(p.estado);
  $<HTMLAnchorElement>('[data-enviar-pedido]', raiz).href = enlaceWhatsApp(mensajePedido(p));
  $<HTMLAnchorElement>('[data-enviar-comprobante]', raiz).href = enlaceWhatsApp(mensajeComprobante(p));
  for (const el of raiz.querySelectorAll<HTMLElement>('[data-solo]')) el.hidden = el.dataset.solo !== (pagaAntes(p.entrega, !!p.datos.recibe) ? 'antes' : 'recibir');
  const transfiere = esperaTransferencia(p);
  const antes = pagaAntes(p.entrega, !!p.datos.recibe);
  $('[data-enviar]', raiz).hidden = transfiere && antes; // el comprobante ya lleva el detalle
  for (const el of raiz.querySelectorAll<HTMLElement>('[data-envio-aparte]')) el.hidden = !(envioAparte(p) && p.envio === null);
  poner('monto-transferir', precio(faltan ? null : p.total));
  $<HTMLAnchorElement>('[data-pedir-total]', raiz).href = enlaceWhatsApp(mensajeTotal(p));
  poner('titulo-transferencia', nombrePago(p.metodo, p.entrega, !!p.datos.recibe));
  for (const el of raiz.querySelectorAll<HTMLElement>('[data-por-confirmar]')) el.hidden = !p.porConfirmar;
  for (const el of raiz.querySelectorAll<HTMLElement>('[data-confirmado]')) el.hidden = p.porConfirmar;

  const pasos = camino(p);
  if (!pasos.includes(p.estado)) pasos.splice(1, Infinity, p.estado); // cancelado o devuelto
  $('[data-guia]', raiz).hidden = !p.guia;
  poner('numero-guia', p.guia ?? '');
  poner('recibe', p.datos.recibe ? `Recibe ${p.datos.recibe}. ` : '');
  const aqui = pasos.indexOf(p.estado);
  $('[data-pasos]', raiz).replaceChildren(...pasos.map((e, i) =>
    h('li', { class: 'flex items-center gap-3 py-1.5', ...(i === aqui ? { 'aria-current': 'step' } : {}) },
      h('span', { class: `size-5 rounded-full border-2 border-noche ${i <= aqui ? 'bg-lima' : 'bg-white'}`, 'aria-hidden': 'true' }),
      h('span', { class: i === aqui ? 'font-titulo text-xl font-semibold' : 'text-tinta' }, nombreEstado[e]))));

  $('[data-lineas]', raiz).replaceChildren(...p.lineas.map((l) =>
    h('li', { class: 'flex items-center gap-3 py-3' },
      h('img', { src: l.imagen, alt: '', width: 64, height: 64, class: 'size-16 rounded-xl object-cover' }),
      h('span', { class: 'grow' }, h('strong', { class: 'font-semibold' }, [l.nombre, l.variante].filter(Boolean).join(', ')), ` × ${l.cantidad}`, l.preventa ? h('span', { class: 'block text-sm text-tinta' }, `Preventa, llega: ${l.preventa}`) : null),
      h('span', { class: 'font-semibold' }, precio(l.precio === null ? null : l.precio * l.cantidad)))));
}
