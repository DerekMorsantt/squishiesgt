import { expect, it } from 'vitest';
import { visitante } from '@/servidor/respuestas';

const de = (ip?: string) => visitante(new Request('https://tienda.test', { headers: ip ? { 'CF-Connecting-IP': ip } : {} }));

it('agrupa cada red IPv6 y distingue cada IPv4', () => {
  expect(de('203.0.113.5')).toBe('203.0.113.5');
  expect(de('2001:db8:1:2::9')).toBe(de('2001:0DB8:1:2:aaaa:bbbb:cccc:dddd'));
  expect(de('2001:db8:1:2::9')).not.toBe(de('2001:db8:1:3::9'));
  expect(de('2001:db8::1')).toBe('2001:db8:0:0::/64');
  expect(de()).toBe('');
});
