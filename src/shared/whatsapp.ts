import { tienda } from '@/data/tienda';
import { precio } from './dinero';
import { nombreEntrega, nombrePago } from './reglas';
import type { Pedido } from './tipos';

export const enlaceWhatsApp = (mensaje = '') =>
  `https://wa.me/${tienda.whatsapp}${mensaje ? `?text=${encodeURIComponent(mensaje)}` : ''}`;

export const direccionCompleta = ({ datos: d }: Pedido) =>
  [d.direccion, d.zona && `zona ${d.zona}`, d.municipio, d.departamento].filter(Boolean).join(', ');

/** Texto del pedido que el cliente envía a la tienda. */
export function mensajePedido(p: Pedido): string {
  return [
    `Hola, deseo confirmar mi pedido ${p.referencia}.`, '',
    ...p.lineas.map((l) => `• ${l.cantidad} × ${[l.nombre, l.variante].filter(Boolean).join(', ')} (${precio(l.precio)})`), '',
    `Envío: ${nombreEntrega[p.entrega]} (${precio(p.envio)})`,
    `Total: ${p.porConfirmar ? 'por confirmar' : precio(p.total)}`,
    `Pago: ${nombrePago(p.metodo, p.entrega)}`, '',
    `Recibe: ${p.datos.nombre}, ${p.datos.telefono}`,
    `Dirección: ${direccionCompleta(p)}`,
    `Referencias: ${p.datos.referencias}`,
  ].join('\n');
}

/** Acompaña la foto del comprobante, que el cliente adjunta en la conversación. */
export const mensajeComprobante = (p: Pedido): string =>
  `Hola, adjunto el comprobante de mi pedido ${p.referencia}${p.porConfirmar ? '' : ` por ${precio(p.total)}`}.`;
