import { env } from 'cloudflare:workers';
import { precio } from '@/shared/dinero';
import { nombreEntrega, nombrePago } from '@/shared/reglas';
import type { Pedido } from '@/shared/tipos';
import { productosActivos } from './fuente';

/** Con estas unidades o menos, el correo avisa que conviene reponer. */
const POCAS = 2;

// La dirección de prueba solo cuenta al compilar para pruebas.
const destino = (import.meta.env.MODE === 'pruebas' && env.AVISO_URL_PRUEBA) || 'https://api.resend.com/emails';

/**
 * Avisa por correo que entró un pedido. No lleva el nombre, el teléfono ni la
 * dirección del cliente: esos datos se ven solo en el panel. Si falla, el
 * pedido ya está guardado y no se afecta.
 */
export async function avisarPedido(p: Pedido, origen: string): Promise<void> {
  if (!env.RESEND_CLAVE || !env.AVISO_CORREO) return;
  const pedidos = new Set(p.lineas.map((l) => l.id));
  const pocas = (await productosActivos().catch(() => [])).flatMap((x) =>
    x.variantes.filter((v) => pedidos.has(v.id) && v.existencias <= POCAS).map((v) => `${[x.nombre, x.existenciasTotales === undefined && v.nombre].filter(Boolean).join(', ')}: ${v.existencias === 0 ? 'agotado' : v.existencias === 1 ? 'queda 1' : `quedan ${v.existencias}`}`));
  const text = [
    `Entró el pedido ${p.referencia}.`, '',
    ...p.lineas.map((l) => `${l.cantidad} × ${[l.nombre, l.variante].filter(Boolean).join(', ')}`), '',
    `Total: ${precio(p.total)}${p.porConfirmar ? ' más el envío, por confirmar' : ''}`,
    `Pago: ${nombrePago(p.metodo, p.entrega, !!p.datos.recibe)}`,
    `Entrega: ${nombreEntrega[p.entrega]}, ${p.datos.departamento}`, '',
    ...(pocas.length ? ['Conviene reponer:', ...new Set(pocas), ''] : []),
    `Ver el pedido: ${origen}/admin/pedidos/${p.referencia}/`,
  ].join('\n');
  try {
    const r = await fetch(destino, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_CLAVE}`, 'Content-Type': 'application/json', 'Idempotency-Key': `pedido/${p.referencia}` },
      body: JSON.stringify({ from: env.AVISO_REMITENTE || 'Squishgt <onboarding@resend.dev>', to: [env.AVISO_CORREO], subject: `Pedido nuevo ${p.referencia}`, text }),
    });
    if (!r.ok) console.error('No se envió el aviso del pedido', p.referencia, r.status);
  } catch (e) {
    console.error('No se envió el aviso del pedido', p.referencia, e);
  }
}
