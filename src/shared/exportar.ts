import { textoHorario } from './horario';
import { nombreEntrega, nombreEstado, nombrePago } from './reglas';
import type { Pedido } from './tipos';
import { direccionCompleta } from './whatsapp';

/** Excel ejecuta como fórmula lo que empieza con estos signos: se antepone un apóstrofo. */
const celda = (v: string | number) => {
  const t = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
  return `"${t.replaceAll('"', '""')}"`;
};
const monto = (n: number | null) => (n === null ? '' : (n / 100).toFixed(2));

export function aCsv(pedidos: Pedido[]): string {
  const filas = pedidos.map((p) => [
    p.referencia, new Date(p.creado).toLocaleString('sv-SE', { timeZone: 'America/Guatemala' }), nombreEstado[p.estado],
    p.datos.nombre, p.datos.telefono, p.datos.correo, p.datos.recibe ?? '', p.datos.telefonoRecibe ?? '', nombreEntrega[p.entrega], direccionCompleta(p), p.datos.referencias, textoHorario(p.datos.horario),
    p.lineas.map((l) => `${l.cantidad} × ${[l.nombre, l.variante].filter(Boolean).join(', ')}`).join('; '), p.lineas.reduce((t, l) => t + l.cantidad, 0),
    monto(p.subtotal), monto(p.descuento), monto(p.canje), monto(p.recargo), monto(p.envio), p.porConfirmar ? '' : monto(p.total), nombrePago(p.metodo, p.entrega, !!p.datos.recibe), p.guia ?? '',
  ]);
  const titulos = ['Pedido', 'Fecha', 'Estado', 'Cliente', 'Teléfono', 'Correo', 'Recibe', 'Teléfono de quien recibe', 'Entrega', 'Dirección', 'Referencias', 'Horario para recibir', 'Productos', 'Unidades', 'Subtotal', 'Descuento', 'Pagado con puntos', 'Recargo contra entrega', 'Envío', 'Total', 'Pago', 'Guía'];
  return `\ufeff${[titulos, ...filas].map((f) => f.map(celda).join(',')).join('\r\n')}\r\n`;
}
