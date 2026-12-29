import { describe, expect, it } from 'vitest';
import { cambiosPermitidos, camino } from '@/shared/estados';
import { aCsv } from '@/shared/exportar';
import { aceptaContraEntrega, cotizar } from '@/shared/reglas';
import type { Articulo, Pedido } from '@/shared/tipos';
import { resumirVentas } from '@/shared/ventas';
import { mensajeEstado } from '@/shared/whatsapp';

const catalogo = new Map<string, Articulo>([['a', { id: 'a', slug: 'a', nombre: 'A', variante: '', precio: 5000, existencias: 9, imagen: '' }]]);
const pedido: Pedido = {
  referencia: 'SQ-ABCDEF', claveUnica: 'x', creado: '2026-12-29T03:00:00.000Z', estado: 'recibido', metodo: 'transferencia', entrega: 'forza',
  datos: { nombre: 'Ana López', telefono: '55551234', correo: '', departamento: 'Petén', municipio: 'Flores', zona: '', direccion: '=HYPERLINK("x")', referencias: '' },
  lineas: [{ id: 'a', nombre: 'A', variante: '', imagen: '', precio: 5000, cantidad: 1 }], subtotal: 5000, envio: 4000, total: 9000, porConfirmar: false,
};

describe('envío gratis', () => {
  it('es para compras mayores a Q200, solo con mensajero', () => {
    const con = (n: number, e: 'mensajero' | 'forza') => cotizar([{ id: 'a', cantidad: n }], catalogo, e).envio;
    expect(con(4, 'mensajero')).toBe(3000); // Q200 exactos
    expect(con(5, 'mensajero')).toBe(0);
    expect(con(5, 'forza')).toBeNull();
  });
});

describe('pedido para otra persona', () => {
  it('se paga antes de enviarlo', () => {
    expect(aceptaContraEntrega('mensajero', 100, true)).toBe(false);
    const p = { ...pedido, entrega: 'mensajero' as const, datos: { ...pedido.datos, recibe: 'Luis Pérez' } };
    expect(cambiosPermitidos(p)).toEqual(['pago-confirmado', 'cancelado']);
    expect(camino(p)[1]).toBe('pago-confirmado');
  });
});

describe('panel', () => {
  it('el archivo de Excel no ejecuta fórmulas y usa la hora de Guatemala', () => {
    const csv = aCsv([pedido]);
    expect(csv.startsWith('\ufeff"Pedido"')).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""x"")`);
    expect(csv).toContain('"2026-12-28 21:00:00"');
  });
  it('calcula la ganancia solo con costo registrado', () => {
    const r = resumirVentas([{ producto: 'a', cantidad: 2, precio: 2500 }, { producto: 'a', cantidad: 1, precio: 2000 }, { producto: 'b', cantidad: 5, precio: 1000 }], new Map([['a', 1000], ['b', null]]));
    expect(r).toMatchObject({ unidades: 8, vendido: 12_000, ganancia: 4000, sinCosto: 1 });
    expect(r.filas[0]?.producto).toBe('b');
  });
  it('el mensaje al cliente corresponde al estado', () => {
    expect(mensajeEstado(pedido, 'https://x')).toContain('7176943137');
    const enviado = mensajeEstado({ ...pedido, estado: 'enviado', guia: 'FD123' }, 'https://x');
    expect(enviado).toContain('FD123');
    expect(enviado).toContain('https://rastreo.forzadelivery.com/');
    expect(enviado).not.toContain('7176943137');
  });
});
