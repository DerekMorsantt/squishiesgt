import { describe, expect, it } from 'vitest';
import { cambiosPermitidos, camino } from '@/shared/estados';
import { aCsv } from '@/shared/exportar';
import { cotizar } from '@/shared/reglas';
import type { Articulo, Pedido } from '@/shared/tipos';
import { resumirVentas } from '@/shared/ventas';
import { llegadaForza, tiempoEntrega } from '@/shared/llegada';
import { horarioValido, textoHorario } from '@/shared/horario';
import { mensajeEstado } from '@/shared/whatsapp';

const catalogo = new Map<string, Articulo>([['a', { id: 'a', slug: 'a', nombre: 'A', variante: '', precio: 5000, existencias: 9, imagen: '' }]]);
const pedido: Pedido = {
  referencia: 'SQ-ABCDEF', claveUnica: 'x', creado: '2026-12-29T03:00:00.000Z', estado: 'recibido', metodo: 'transferencia', entrega: 'forza',
  datos: { nombre: 'Ana López', telefono: '55551234', correo: '', departamento: 'Petén', municipio: 'Flores', zona: '', direccion: '=HYPERLINK("x")', referencias: '' },
  lineas: [{ id: 'a', nombre: 'A', variante: '', imagen: '', precio: 5000, cantidad: 1 }], subtotal: 5000, descuento: 0, canje: 0, recargo: 0, envio: 4000, total: 9000, porConfirmar: false,
};

describe('envío', () => {
  it('cuesta lo mismo sin importar el monto de la compra', () => {
    const con = (n: number, e: 'mensajero' | 'forza') => cotizar([{ id: 'a', cantidad: n }], catalogo, e).envio;
    expect([con(1, 'mensajero'), con(9, 'mensajero')]).toEqual([3000, 3000]);
    expect(con(9, 'forza')).toBeNull();
  });
});

describe('pedido para otra persona', () => {
  it('con transferencia se paga antes; con efectivo, al recibir', () => {
    expect(cambiosPermitidos({ ...pedido, metodo: 'contra-entrega', datos: { ...pedido.datos, recibe: 'Luis Pérez' } })).toContain('preparando');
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

describe('descuento, recargo y tiempos', () => {
  const q = (n: number, e: 'mensajero' | 'forza' | null, m: 'contra-entrega' | 'transferencia' | null) => cotizar([{ id: 'a', cantidad: n }], catalogo, e, m);
  it('descuenta 5 % desde 4 unidades', () => {
    expect(q(3, 'mensajero', null)).toMatchObject({ descuento: 0, total: 18_000 });
    expect(q(4, 'mensajero', null)).toMatchObject({ descuento: 1000, total: 22_000 });
  });
  it('cobra 4 % solo con Forza y contra entrega, después del descuento', () => {
    expect(q(4, 'forza', 'contra-entrega')).toMatchObject({ recargo: 760, total: 19_760 });
    expect(q(4, 'forza', 'transferencia').recargo).toBe(0);
    expect(q(4, 'mensajero', 'contra-entrega').recargo).toBe(0);
  });
  it('dice lunes o martes solo si el pedido se hace jueves o viernes', () => {
    const forza = (d: string) => tiempoEntrega('forza', new Date(d));
    for (const d of ['2027-01-07T18:00:00Z', '2027-01-08T18:00:00Z', '2027-01-09T03:00:00Z']) expect(forza(d)).toBe('Entrega estimada: lunes o martes.');
    for (const d of ['2027-01-07T03:00:00Z', '2027-01-06T18:00:00Z', '2027-01-09T18:00:00Z', '2027-01-10T18:00:00Z']) expect(forza(d)).toBe('Tiempo estimado de entrega: 2 días.');
    expect(tiempoEntrega('mensajero', new Date('2027-01-07T18:00:00Z'))).toContain('de 1 a 2 días');
  });
  it('calcula cuándo llega Forza', () => {
    const el = (d: string) => llegadaForza(new Date(`${d}T18:00:00Z`));
    expect(el('2026-12-28')).toBe('el miércoles 30 de diciembre'); // lunes
    expect(el('2027-01-07')).toBe('el lunes 11 de enero o el martes 12 de enero'); // jueves
    expect(el('2027-01-08')).toBe('el lunes 11 de enero o el martes 12 de enero'); // viernes
    expect(llegadaForza(new Date('2027-01-09T03:00:00Z'))).toContain('lunes 11'); // todavía viernes en Guatemala
  });
});

describe('horario para recibir', () => {
  it('acepta todo el día o un rango dentro del horario', () => {
    for (const v of ['todo', '8-17', '16-17']) expect(horarioValido(v), v).toBe(true);
    for (const v of ['', '7-10', '12-12', '15-10', '9-18', '8-', '<b>']) expect(horarioValido(v), v).toBe(false);
    expect(textoHorario('8-12')).toBe('De 8:00 a. m. a 12:00 p. m.');
    expect(textoHorario(undefined)).toBe('');
  });
});
