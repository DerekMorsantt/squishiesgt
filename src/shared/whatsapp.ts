import { envios, tienda } from '@/data/tienda';
import { esperaTransferencia } from './estados';
import { precio, textoMonto } from './dinero';
import { desglose, nombreEntrega, nombrePago, pagaAntes } from './reglas';
import { llegadaForza } from './llegada';
import type { Pedido } from './tipos';

export const enlaceWhatsApp = (mensaje = '') =>
  `https://wa.me/${tienda.whatsapp}${mensaje ? `?text=${encodeURIComponent(mensaje)}` : ''}`;

export const direccionCompleta = ({ datos: d }: Pedido) =>
  [d.direccion, d.zona && `zona ${d.zona}`, d.municipio, d.departamento].filter(Boolean).join(', ');

/** Texto del pedido que el cliente envía a la tienda. */
export function mensajePedido(p: Pedido): string {
  return [
    `Hola, deseo confirmar mi pedido ${p.referencia}.`, '',
    ...p.lineas.map((l) => `• ${l.cantidad} × ${[l.nombre, l.variante].filter(Boolean).join(', ')} (${precio(l.precio)})${l.preventa ? ` Preventa, llega: ${l.preventa}` : ''}`), '',
    `Entrega: ${nombreEntrega[p.entrega]}`,
    ...desglose(p).map((x) => `${x.texto}: ${textoMonto(x.clave, x.monto)}`),
    `Pago: ${nombrePago(p.metodo, p.entrega, !!p.datos.recibe)}`, '',
    ...(p.datos.recibe
      ? [`Compra: ${p.datos.nombre}, ${p.datos.telefono}`, `Recibe: ${p.datos.recibe}, ${p.datos.telefonoRecibe}`, 'Enviar sin mostrar el precio.']
      : [`Recibe: ${p.datos.nombre}, ${p.datos.telefono}`]),
    `Dirección: ${direccionCompleta(p)}`,
    `Referencias: ${p.datos.referencias}`,
  ].join('\n');
}

/** Acompaña la foto del comprobante, que el cliente adjunta en la conversación. */
export const mensajeComprobante = (p: Pedido): string =>
  `Hola, adjunto el comprobante de mi pedido ${p.referencia}${p.porConfirmar ? '' : ` por ${precio(p.total)}`}.`;

const cobroPrevio = (p: Pedido) => pagaAntes(p.entrega, !!p.datos.recibe);

/** Mensaje listo para que la tienda avise al cliente cómo va su pedido. */
export function mensajeEstado(p: Pedido, seguimiento: string, enviado?: Date): string {
  const llega = p.entrega === 'forza' && enviado ? `\nLlega aproximadamente ${llegadaForza(enviado)}.` : '';
  const { banco, tipo, numero, titular } = tienda.cuenta;
  const pagar = `Total: ${precio(p.total)}\nCuenta: ${banco}, ${tipo} ${numero}, a nombre de ${titular}`;
  const transfiere = esperaTransferencia(p);
  const texto: Record<Pedido['estado'], string> = {
    recibido: p.porConfirmar ? 'Recibimos su pedido. Pronto le confirmaremos el total con el envío.'
      : transfiere && cobroPrevio(p) ? `Recibimos su pedido. Para enviarlo, realice la transferencia y mándenos el comprobante.\n${pagar}` : `Recibimos su pedido. El total es ${precio(p.total)}.`,
    'pago-confirmado': 'Confirmamos su pago. Muchas gracias.',
    preparando: 'Estamos preparando su pedido.',
    enviado: p.entrega === 'forza' ? `Su pedido ya fue enviado por Forza.${p.guia ? `\nGuía: ${p.guia}\nRastreo: ${envios.rastreoForza}` : ''}${llega}` : 'Su pedido ya va en camino con nuestro mensajero.',
    'en-transito': p.guia ? `Su pedido está en tránsito.\nGuía: ${p.guia}\nRastreo: ${envios.rastreoForza}` : 'Su pedido está en tránsito.',
    entregado: 'Su pedido fue entregado. Esperamos que lo disfrute. Nos encantaría leer su opinión en la página del producto.',
    cancelado: 'Su pedido fue cancelado. Si tiene alguna duda, estamos para servirle.',
    devuelto: 'Registramos la devolución de su pedido.',
  };
  const alRecibir = transfiere && !cobroPrevio(p) && ['enviado', 'en-transito'].includes(p.estado) ? `\nAl recibirlo puede transferir.\n${pagar}` : '';
  return `Hola, ${p.datos.nombre.split(' ')[0]}. Le escribimos de ${tienda.nombre} sobre su pedido ${p.referencia}.\n\n${texto[p.estado]}${alRecibir}\n\nVer su pedido: ${seguimiento}`;
}
