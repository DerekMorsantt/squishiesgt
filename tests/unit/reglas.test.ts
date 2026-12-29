import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { departamentos } from '@/data/guatemala';
import { categorias, productos, tipos } from '@/data/catalogo';
import { ordenarVendidos } from '@/shared/vendidos';
import { camino, cambiosPermitidos, esperaTransferencia } from '@/shared/estados';
import { validarOpinion } from '@/shared/opinion';
import { prepararVideo } from '@/scripts/video';
import { quetzales } from '@/shared/dinero';
import { aceptaContraEntrega, cotizar, entregaPara, limpiarLineas, normalizarTelefono, validarDatos } from '@/shared/reglas';
import type { Articulo, DatosEntrega } from '@/shared/tipos';

const art = (id: string, precio: number | null, existencias: number): [string, Articulo] =>
  [id, { id, slug: id, nombre: id, variante: '', precio, existencias, imagen: '' }];
const catalogo = new Map([art('a', 5000, 10), art('b', 3550, 2), art('agotado', 1000, 0), art('sin-precio', null, 5)]);

const datos: DatosEntrega = {
  nombre: 'Ana López', telefono: '5555 1234', correo: '', departamento: 'Guatemala', municipio: 'Guatemala',
  zona: '10', direccion: '5a avenida 10-20', referencias: 'Portón negro',
};

describe('territorio', () => {
  it('tiene 22 departamentos y 340 municipios sin repetir', () => {
    expect(Object.keys(departamentos)).toHaveLength(22);
    expect(Object.values(departamentos).flat()).toHaveLength(340);
    for (const m of Object.values(departamentos)) expect(new Set(m).size).toBe(m.length);
  });
  it('usa mensajero en todo el departamento de Guatemala y Forza en los demás', () => {
    expect(entregaPara('Guatemala', 'Guatemala')).toBe('mensajero');
    for (const m of departamentos.Guatemala ?? []) expect(entregaPara('Guatemala', m)).toBe('mensajero');
    expect(entregaPara('Guatemala', '')).toBe('mensajero');
    expect(entregaPara('', '')).toBeNull();
    expect(entregaPara('Petén', 'Flores')).toBe('forza');
    expect(entregaPara('Petén', 'Mixco')).toBeNull();
    expect(entregaPara('constructor', 'x')).toBeNull();
  });
});

describe('cotización', () => {
  it('suma con precios del catálogo y agrega el envío', () => {
    const c = cotizar([{ id: 'a', cantidad: 2 }, { id: 'b', cantidad: 1 }], catalogo, 'mensajero');
    expect(c.subtotal).toBe(13550);
    expect(c.total).toBe(13550 + (c.envio ?? 0));
    expect(c.avisos).toEqual([]);
  });
  it('no inventa montos cuando falta un precio o el envío varía', () => {
    const c = cotizar([{ id: 'a', cantidad: 1 }, { id: 'sin-precio', cantidad: 2 }], catalogo, 'forza');
    expect(c.faltanPrecios).toBe(true);
    expect(c.envio).toBeNull();
    expect(c.subtotal).toBe(5000);
    expect(cotizar([{ id: 'a', cantidad: 1 }], catalogo, 'mensajero')).toMatchObject({ faltanPrecios: false, envio: 3000, total: 8000 });
  });
  it('ajusta a las existencias y avisa', () => {
    const c = cotizar([{ id: 'b', cantidad: 9 }, { id: 'agotado', cantidad: 1 }, { id: 'nada', cantidad: 1 }], catalogo, null);
    expect(c.lineas).toHaveLength(1);
    expect(c.lineas[0]?.cantidad).toBe(2);
    expect(c.avisos).toHaveLength(3);
    expect(c.envio).toBeNull();
  });
  it('comparte las existencias entre los colores de un producto', () => {
    const color = (id: string): [string, Articulo] => [id, { id, slug: 'oso', nombre: 'Oso', variante: id, precio: 2500, existencias: 5, existenciasTotales: 5, imagen: '' }];
    const osos = new Map([color('rosa'), color('celeste'), color('amarillo')]);
    const c = cotizar([{ id: 'rosa', cantidad: 3 }, { id: 'celeste', cantidad: 4 }, { id: 'amarillo', cantidad: 1 }], osos, null);
    expect(c.lineas.map((l) => l.cantidad)).toEqual([3, 2]);
    expect(c.avisos).toHaveLength(2);
    expect(c.subtotal).toBe(12500);
  });
  it('ignora cantidades manipuladas y une repetidos', () => {
    expect(limpiarLineas([{ id: 'a', cantidad: -3 }, { id: 'a', cantidad: 1.5 }, { id: 'a', cantidad: NaN }])).toEqual([]);
    expect(limpiarLineas([{ id: 'a', cantidad: 1 }, { id: 'a', cantidad: 2 }])).toEqual([{ id: 'a', cantidad: 3 }]);
  });
  it('limita contra entrega de Forza a Q5,000', () => {
    expect(aceptaContraEntrega('forza', 500_000)).toBe(true);
    expect(aceptaContraEntrega('forza', 500_001)).toBe(false);
    expect(aceptaContraEntrega('mensajero', 900_000)).toBe(true);
  });
});

describe('datos del comprador', () => {
  it('normaliza teléfonos', () => {
    expect(normalizarTelefono('+502 5555-1234')).toBe('55551234');
    expect(normalizarTelefono('50212345')).toBe('50212345');
    expect(normalizarTelefono('1234')).toBeNull();
  });
  it('acepta datos completos y pide zona solo en la capital', () => {
    expect(validarDatos(datos).errores).toEqual({});
    expect(validarDatos({ ...datos, zona: '' }).errores.zona).toBeDefined();
    expect(validarDatos({ ...datos, municipio: 'Mixco', zona: '' }).errores).toEqual({});
  });
  it('señala lo que falta', () => {
    const vacio = Object.fromEntries(Object.keys(datos).map((k) => [k, ''])) as unknown as DatosEntrega;
    expect(Object.keys(validarDatos(vacio).errores).sort()).toEqual(['departamento', 'direccion', 'nombre', 'referencias', 'telefono']);
  });
});

describe('catálogo', () => {
  it('no repite identificadores y usa categorías y tipos existentes', () => {
    for (const x of productos.flatMap((p) => p.tipos)) expect(tipos.some((t) => t.slug === x)).toBe(true);
    const ids = productos.flatMap((p) => p.variantes.map((v) => v.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(productos.map((p) => p.slug)).size).toBe(productos.length);
    for (const p of productos) expect(categorias.some((c) => c.slug === p.categoria)).toBe(true);
  });
  it('tiene cada foto y su miniatura', () => {
    for (const f of productos.flatMap((p) => [p.portada, ...p.variantes.flatMap((v) => v.fotos)])) {
      expect(existsSync(`public/${f}`), f).toBe(true);
      expect(existsSync(`public/${f.replace('.webp', '-m.webp')}`), f).toBe(true);
    }
  });
  it('muestra quetzales', () => {
    expect(quetzales(4500)).toBe('Q45');
    expect(quetzales(123450)).toBe('Q1,234.50');
  });
});

describe('los más vendidos', () => {
  const p = (slug: string, destacado: boolean, existencias = 1) => ({ ...productos[0]!, slug, destacado, variantes: [{ ...productos[0]!.variantes[0], existencias }] as (typeof productos)[0]['variantes'] });
  it('ordena por ventas, completa con los elegidos y omite los agotados', () => {
    const lista = [p('elegido', true), p('nada', false), p('poco', false), p('mucho', false), p('agotado', true, 0)];
    const ventas = new Map([['poco', 1], ['mucho', 5], ['agotado', 9]]);
    expect(ordenarVendidos(lista, ventas, 4).map((x) => x.slug)).toEqual(['mucho', 'poco', 'elegido']);
    expect(ordenarVendidos(lista, ventas, 1).map((x) => x.slug)).toEqual(['mucho']);
  });
});

describe('transferencias', () => {
  const siguen = (entrega: 'forza' | 'mensajero') => camino({ metodo: 'transferencia', entrega }).slice(0, -1).map((estado, i, c) =>
    cambiosPermitidos({ estado, entrega, metodo: 'transferencia' }).includes(c[i + 1] ?? 'entregado'));
  it('el recorrido que ve el cliente es posible en el panel', () => {
    expect(siguen('forza').every(Boolean) && siguen('mensajero').every(Boolean)).toBe(true);
  });
  it('por Forza no se prepara sin pago; con mensajero no se entrega sin pago', () => {
    expect(cambiosPermitidos({ estado: 'recibido', entrega: 'forza', metodo: 'transferencia' })).toEqual(['pago-confirmado', 'cancelado']);
    expect(cambiosPermitidos({ estado: 'enviado', entrega: 'mensajero', metodo: 'transferencia' })).not.toContain('entregado');
    expect(cambiosPermitidos({ estado: 'recibido', entrega: 'forza', metodo: 'contra-entrega' })).toContain('preparando');
    expect(esperaTransferencia({ estado: 'preparando', entrega: 'forza', metodo: 'transferencia' })).toBe(false);
  });
});

describe('opiniones y videos', () => {
  it('rechaza opiniones incompletas', () => {
    const buena = { producto: 'x', nombre: ' Ana ', estrellas: '5', texto: 'Muy suave' };
    expect(validarOpinion(buena)).toEqual({ opinion: { producto: 'x', nombre: 'Ana', estrellas: 5, texto: 'Muy suave' } });
    for (const mala of [{ estrellas: '6' }, { estrellas: '' }, { nombre: '' }, { texto: ' ' }]) expect(validarOpinion({ ...buena, ...mala })).toHaveProperty('mensaje');
  });
  it('borra la ubicación del video y rechaza formatos que no se ven en todos los teléfonos', async () => {
    const archivo = (t: string) => new File([Buffer.from(t, 'latin1')], 'v.mov');
    const r = await prepararVideo(archivo('\0\0\0\x14ftypqt  \xff\xfe avc1 +14.6349-090.5069+1500.000/ fin'));
    expect('video' in r && Buffer.from(await r.video.arrayBuffer()).toString('latin1')).toBe('\0\0\0\x14ftypqt  \xff\xfe avc1 +00.0000-000.0000+0000.000/ fin');
    expect(await prepararVideo(archivo('\0\0\0\x14ftypqt  hvc1'))).toHaveProperty('mensaje');
    expect(await prepararVideo(archivo('no es un video'))).toHaveProperty('mensaje');
  });
});
