import { describe, expect, it } from 'vitest';
import { correoValido } from '@/shared/cuenta';
import { puntosGanados, puntosNecesarios } from '@/shared/puntos';
import { cotizar, desglose } from '@/shared/reglas';
import type { Articulo } from '@/shared/tipos';

const catalogo = new Map<string, Articulo>([
  ['a', { id: 'a', slug: 'a', nombre: 'A', variante: '', precio: 2500, existencias: 9, imagen: '' }],
  ['x', { id: 'x', slug: 'x', nombre: 'X', variante: '', precio: null, existencias: 9, imagen: '' }],
]);

describe('puntos', () => {
  it('se gana uno por quetzal en productos, y nada si se pagó con puntos', () => {
    expect(puntosGanados({ subtotal: 10_000, descuento: 500, canje: 0 })).toBe(95);
    expect(puntosGanados({ subtotal: 25_000, descuento: 0, canje: 0 })).toBe(250);
    expect(puntosGanados({ subtotal: 26_400, descuento: 1320, canje: 0 })).toBe(313); // más de Q250 ya con descuento: 1.25 por quetzal
    expect(puntosGanados({ subtotal: 2500, descuento: 0, canje: 2500 })).toBe(0);
    expect(puntosNecesarios(2500)).toBe(500);
  });
  it('pagan todos los productos, nunca una parte ni el envío', () => {
    const c = cotizar([{ id: 'a', cantidad: 4 }], catalogo, 'mensajero', 'contra-entrega', true);
    expect(c).toMatchObject({ subtotal: 10_000, descuento: 500, canje: 9500, envio: 3000, total: 3000 });
    expect(desglose(c).find((x) => x.clave === 'canje')).toMatchObject({ texto: 'Pagado con 1,900 puntos', monto: -9500 });
    expect(cotizar([{ id: 'a', cantidad: 1 }], catalogo, 'forza', 'contra-entrega', true)).toMatchObject({ recargo: 0, total: 0 });
    expect(cotizar([{ id: 'a', cantidad: 1 }, { id: 'x', cantidad: 1 }], catalogo, 'mensajero', null, true).canje).toBe(0);
  });
});

it('el correo se limpia y no admite varios destinos', () => {
  expect(correoValido(' Ana@Example.com ')).toBe('ana@example.com');
  for (const malo of ['ana', 'ana@x', 'a@x.com,b@x.com', 'Ana <a@x.com>', `${'a'.repeat(120)}@x.com`, null, ['a@x.com']]) expect(correoValido(malo)).toBeNull();
});
