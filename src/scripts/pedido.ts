import { maximoComprobante, tipoComprobante } from '@/shared/comprobante';
import { precio } from '@/shared/dinero';
import { nombreEntrega, nombreEstado } from '@/shared/reglas';
import type { EstadoPedido, Pedido } from '@/shared/tipos';
import { direccionCompleta, enlaceWhatsApp, mensajePedido } from '@/shared/whatsapp';
import { $, h } from './dom';
import { buscar, enviarComprobante } from './pedidos';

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
  $(`[data-${p.metodo}]`, raiz).hidden = !['recibido', 'pago-pendiente', 'preparando'].includes(p.estado) || (p.metodo === 'transferencia' && p.estado !== 'pago-pendiente');
  $<HTMLAnchorElement>('[data-enviar-pedido]', raiz).href = enlaceWhatsApp(mensajePedido(p));
  for (const el of raiz.querySelectorAll<HTMLElement>('[data-por-confirmar]')) el.hidden = !p.porConfirmar;
  for (const el of raiz.querySelectorAll<HTMLElement>('[data-confirmado]')) el.hidden = p.porConfirmar;

  const inicio: EstadoPedido[] = p.metodo === 'transferencia' ? ['pago-pendiente', 'pago-confirmado'] : ['recibido'];
  const camino: EstadoPedido[] = [...inicio, 'preparando', 'enviado', 'en-transito', 'entregado'];
  if (!camino.includes(p.estado)) camino.splice(1, Infinity, p.estado); // cancelado o devuelto
  $('[data-guia]', raiz).textContent = p.guia ? `Número de guía: ${p.guia}` : '';
  const aqui = camino.indexOf(p.estado);
  $('[data-pasos]', raiz).replaceChildren(...camino.map((e, i) =>
    h('li', { class: 'flex items-center gap-3 py-1.5', ...(i === aqui ? { 'aria-current': 'step' } : {}) },
      h('span', { class: `size-5 rounded-full border-2 border-noche ${i <= aqui ? 'bg-lima' : 'bg-white'}`, 'aria-hidden': 'true' }),
      h('span', { class: i === aqui ? 'font-titulo text-xl font-semibold' : 'text-tinta' }, nombreEstado[e]))));

  $('[data-lineas]', raiz).replaceChildren(...p.lineas.map((l) =>
    h('li', { class: 'flex items-center gap-3 py-3' },
      h('img', { src: l.imagen, alt: '', width: 64, height: 64, class: 'size-16 rounded-xl object-cover' }),
      h('span', { class: 'grow' }, h('strong', { class: 'font-semibold' }, [l.nombre, l.variante].filter(Boolean).join(', ')), ` × ${l.cantidad}`),
      h('span', { class: 'font-semibold' }, precio(l.precio === null ? null : l.precio * l.cantidad)))));

  const estado = $('#estado-comprobante');
  const recibido = (n: string) => { estado.textContent = `${n} quedó en revisión. Su pago sigue pendiente hasta verificarlo.`; };
  if (p.comprobante) recibido(p.comprobante);
  const entrada = $<HTMLInputElement>('#comprobante');
  entrada.addEventListener('change', async () => {
    const archivo = entrada.files?.[0];
    if (!archivo) return;
    const falla = archivo.size > maximoComprobante ? 'El archivo pesa más de 5 MB. Puede enviar una captura de pantalla.'
      : tipoComprobante(new Uint8Array(await archivo.slice(0, 16).arrayBuffer())) ? '' : 'Ese archivo no es una imagen ni un PDF válido.';
    if (falla) { estado.textContent = falla; entrada.value = ''; return; }
    estado.textContent = 'Enviando…';
    const error = await enviarComprobante(p, archivo).catch(() => 'No pudimos enviarlo. Revise su conexión e intente de nuevo.');
    if (error) { estado.textContent = error; entrada.value = ''; } else recibido(archivo.name);
  });
}
