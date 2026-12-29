import { expect, test } from 'vitest';
import { direccionPrincipal } from '../../src/servidor/direccion';

test('las otras direcciones llevan a squishgt.com sin perder la página', () => {
  const a = (u: string) => direccionPrincipal(new URL(u));
  expect(a('https://www.squishgt.com/catalogo/?tipo=cera')).toBe('https://squishgt.com/catalogo/?tipo=cera');
  expect(a('https://squishiesgt.squishgt.workers.dev/admin/')).toBe('https://squishgt.com/admin/');
  expect(new URL(a('https://www.squishgt.com//otra.example/')!).hostname).toBe('squishgt.com');
  expect(a('https://squishgt.com/')).toBeNull();
  expect(a('http://localhost:4330/')).toBeNull();
});
