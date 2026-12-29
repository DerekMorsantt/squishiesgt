import { envios, tienda } from '@/data/tienda';
import { esperaTransferencia } from './estados';
import { precio, textoMonto } from './dinero';
import { desglose, nombreEntrega, nombrePago, pagaAntes } from './reglas';
import { textoHorario } from './horario';
import { llegadaForza } from './llegada';
import type { Pedido } from './tipos';

export const enlaceWhatsApp = (mensaje = '') =>
  `https://wa.me/${tienda.whatsapp}${mensaje ? `?text=${encodeURIComponent(mensaje)}` : ''}`;

export const direccionCompleta = ({ datos: d }: Pedido) =>
  [d.direccion, d.zona && `zona ${d.zona}`, d.municipio, d.departamento].filter(Boolean).join(', ');

const detalle = (p: Pedido): string[] => [
  ...p.lineas.map((l) => `• ${l.cantidad} × ${[l.nombre, l.variante].filter(Boolean).join(', ')} (${precio(l.precio)})${l.preventa ? ` Preventa, llega: ${l.preventa}` : ''}`), '',
  `Entrega: ${nombreEntrega[p.entrega]}`,
  ...desglose(p).map((x) => `${x.texto}: ${textoMonto(x.monto)}`),
  `Pago: ${nombrePago(p.metodo, p.entrega, !!p.datos.recibe)}`, '',
  ...(p.datos.recibe
    ? [`Compra: ${p.datos.nombre}, ${p.datos.telefono}`, `Recibe: ${p.datos.recibe}, ${p.datos.telefonoRecibe}`, ...(p.metodo === 'transferencia' ? ['Enviar sin mostrar el precio.'] : [])]
    : [`Recibe: ${p.datos.nombre}, ${p.datos.telefono}`]),
  `Dirección: ${direccionCompleta(p)}`,
  `Referencias: ${p.datos.referencias}`,
  ...(p.datos.horario ? [`Horario para recibir: ${textoHorario(p.datos.horario)}`] : []),
];

/** Texto del pedido que el cliente envía a la tienda. */
export const mensajePedido = (p: Pedido): string => [`Hola, deseo confirmar mi pedido ${p.referencia}.`, '', ...detalle(p)].join('\n');

/** Acompaña la foto del comprobante, que el cliente adjunta en la conversación. */
export const mensajeComprobante = (p: Pedido): string => [`Hola, adjunto el comprobante de pago de mi pedido ${p.referencia}.`, '', ...detalle(p)].join('\n');

/** Para pagar productos y envío en una sola transferencia. */
export const mensajeTotal = (p: Pedido): string => [`Hola, deseo conocer el total con envío de mi pedido ${p.referencia} antes de transferir.`, '', ...detalle(p)].join('\n');

const cobroPrevio = (p: Pedido) => pagaAntes(p.entrega, !!p.datos.recibe);

/** Mensaje listo para que la tienda avise al cliente cómo va su pedido. */
export function mensajeEstado(p: Pedido, seguimiento: string, enviado?: Date): string {
  const llega = p.entrega === 'forza' && enviado ? `\nLlega aproximadamente ${llegadaForza(enviado)}.` : '';
  const { banco, tipo, numero, titular } = tienda.cuenta;
  const pagar = `${p.envio === null ? 'Total sin envío' : 'Total'}: ${precio(p.total)}\nCuenta: ${banco}, ${tipo} ${numero}, a nombre de ${titular}`;
  const transfiere = esperaTransferencia(p);
  const texto: Record<Pedido['estado'], string> = {
    recibido: transfiere && cobroPrevio(p) ? `Recibimos tu pedido. Para prepararlo, realiza la transferencia y envíanos el comprobante de pago.\n${pagar}${p.envio === null ? '\n\nEl envío puedes pagarlo a Forza al recibir. Si prefieres hacer un solo pago, escríbenos y te confirmamos el total con envío.' : ''}`
      : p.porConfirmar ? 'Recibimos tu pedido. Pronto te confirmaremos el total con el envío.' : `Recibimos tu pedido. El total es ${precio(p.total)}.`,
    'pago-confirmado': 'Confirmamos tu pago. Muchas gracias.',
    preparando: 'Estamos preparando tu pedido.',
    enviado: p.entrega === 'forza' ? `Tu pedido ya fue enviado por Forza.${p.guia ? `\nGuía: ${p.guia}\nRastreo: ${envios.rastreoForza}` : ''}${llega}` : 'Tu pedido ya va en camino con nuestro mensajero.',
    'en-transito': p.guia ? `Tu pedido está en tránsito.\nGuía: ${p.guia}\nRastreo: ${envios.rastreoForza}` : 'Tu pedido está en tránsito.',
    entregado: 'Tu pedido fue entregado. Esperamos que lo disfrutes. Nos encantaría leer tu opinión en la página del producto.',
    cancelado: 'Tu pedido fue cancelado. Si tienes alguna duda, con gusto te ayudamos.',
    devuelto: 'Registramos la devolución de tu pedido.',
  };
  const alRecibir = transfiere && !cobroPrevio(p) && ['enviado', 'en-transito'].includes(p.estado) ? `\nAl recibirlo puedes transferir.\n${pagar}` : '';
  return `Hola, ${p.datos.nombre.split(' ')[0]}. Te escribimos de ${tienda.nombre} sobre tu pedido ${p.referencia}.\n\n${texto[p.estado]}${alRecibir}\n\nVer tu pedido: ${seguimiento}`;
}
