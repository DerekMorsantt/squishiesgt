import { maximoComprobante, tipoComprobante } from '@/shared/comprobante';
import { quetzales } from '@/shared/dinero';
import { nombreEntrega, nombreEstado } from '@/shared/reglas';
import type { EstadoPedido, Pedido } from '@/shared/tipos';
import { $, h } from './dom';
import { anotarComprobante, buscar } from './pedidos';

const raiz = $('[data-pedido]');
const pedido = buscar(new URLSearchParams(location.search).get('ref') ?? '');
$('[data-no-existe]', raiz).hidden = !!pedido;
$('[data-existe]', raiz).hidden = !pedido;
if (pedido) pintar(pedido);

function pintar(p: Pedido): void {
  const poner = (clave: string, texto: string) => {
    for (const el of raiz.querySelectorAll(`[data-${clave}]`)) el.textContent = texto;
  };
  poner('nombre', p.datos.nombre.split(' ')[0] ?? '');
  poner('referencia', p.referencia);
  poner('monto', quetzales(p.total));
  poner('subtotal', quetzales(p.subtotal));
  poner('envio', quetzales(p.envio));
  poner('entrega', nombreEntrega[p.entrega]);
  poner('direccion', [p.datos.direccion, p.datos.zona && `zona ${p.datos.zona}`, p.datos.municipio, p.datos.departamento].filter(Boolean).join(', '));
  $(`[data-${p.metodo}]`, raiz).hidden = false;

  const inicio: EstadoPedido[] = p.metodo === 'transferencia' ? ['pago-pendiente', 'pago-confirmado'] : ['recibido'];
  const camino: EstadoPedido[] = [...inicio, 'preparando', 'enviado', 'en-transito', 'entregado'];
  const aqui = camino.indexOf(p.estado);
  $('[data-pasos]', raiz).replaceChildren(...camino.map((e, i) =>
    h('li', { class: 'flex items-center gap-3 py-1.5', ...(i === aqui ? { 'aria-current': 'step' } : {}) },
      h('span', { class: `size-5 rounded-full border-2 border-noche ${i <= aqui ? 'bg-lima' : 'bg-white'}`, 'aria-hidden': 'true' }),
      h('span', { class: i === aqui ? 'font-titulo text-xl font-semibold' : 'text-tinta' }, nombreEstado[e]))));

  $('[data-lineas]', raiz).replaceChildren(...p.lineas.map((l) =>
    h('li', { class: 'flex items-center gap-3 py-3' },
      h('img', { src: l.imagen, alt: '', width: 64, height: 55, class: 'w-16' }),
      h('span', { class: 'grow' }, h('strong', { class: 'font-semibold' }, [l.nombre, l.variante].filter(Boolean).join(', ')), ` × ${l.cantidad}`),
      h('span', { class: 'font-semibold' }, quetzales(l.precio * l.cantidad)))));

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
    anotarComprobante(p.referencia, archivo.name);
    recibido(archivo.name);
  });
}
