import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { expect, test as base, type APIRequestContext, type BrowserContext, type Page } from '@playwright/test';
import { generateKeyPair, importPKCS8, SignJWT } from 'jose';

const origen = 'http://localhost:4330';

/** Imita a Turnstile en el navegador: entrega un pase sin salir a internet. */
const conTurnstile = (c: BrowserContext, pase = 'pase-') => c.route('https://challenges.cloudflare.com/**', (r) => r.fulfill({
  contentType: 'text/javascript', body: `window.turnstile = { render: (caja, o) => { setTimeout(() => ${pase ? `o.callback('${pase}' + o.action)` : "o['error-callback']()"}, 50); return 'w'; }, remove() {} };`,
}));
const test = base.extend({ context: async ({ context }, usar) => { await conTurnstile(context); await usar(context); } });

/** Imita la comprobación de Cloudflare: acepta «pase-pedido» y «pase-opinion». */
const comprobador = createServer((q, s) => {
  let t = '';
  q.on('data', (d) => { t += d; }).on('end', () => {
    const { secret, response } = JSON.parse(t) as { secret: string; response: string };
    const [marca, action, hostname = 'localhost'] = response.split('-');
    if (action === 'caido') { s.statusCode = 503; s.end(); return; }
    s.setHeader('Content-Type', 'application/json');
    s.end(JSON.stringify({ success: secret === 'clave-robot-falsa' && marca === 'pase', action, hostname }));
  });
});
test.beforeAll(() => new Promise<void>((si) => { comprobador.listen(4332, '127.0.0.1', si); }));
test.afterAll(() => new Promise<void>((si) => { comprobador.close(() => si()); comprobador.closeAllConnections(); }));
const llave = () => importPKCS8(readFileSync('tests/nube/.local/llave.pem', 'utf8'), 'RS256');
interface Firma { correo?: string; aud?: string; emisor?: string; vence?: string; ajena?: boolean }
async function firmar({ correo = 'admin@example.com', aud = 'panel-de-pruebas', emisor = 'pruebas', vence = '1h', ajena }: Firma = {}) {
  return new SignJWT({ email: correo }).setProtectedHeader({ alg: 'RS256', kid: 'pruebas' }).setIssuedAt(Date.now() / 1000 - 7200 | 0)
    .setIssuer(`https://${emisor}.cloudflareaccess.com`).setAudience(aud).setExpirationTime(vence)
    .sign(ajena ? (await generateKeyPair('RS256')).privateKey : await llave());
}
const comoAdmin = async () => ({ Origin: origen, 'Cf-Access-Jwt-Assertion': await firmar() });

const vigilar = (page: Page) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  return errores;
};

interface Articulo { id: string; precio: number; existencias: number; slug: string }
const articulo = async (r: APIRequestContext, id: string) => ((await (await r.get('catalogo.json')).json()) as Articulo[]).find((a) => a.id === id);
const datos = { nombre: 'Ana López', telefono: '55551234', correo: '', departamento: 'Guatemala', municipio: 'Guatemala', zona: '10', direccion: '5a avenida 10-20', referencias: 'Portón negro' };
let ip = 0;
const pedir = (r: APIRequestContext, cambios: Record<string, unknown> = {}) => r.post('api/pedidos/', {
  headers: { Origin: origen, 'CF-Connecting-IP': `203.0.113.${++ip}` },
  data: { robot: 'pase-pedido', claveUnica: randomUUID(), metodo: 'contra-entrega', datos, lineas: [{ id: 'barra-de-chocolate-squishy', cantidad: 1 }], totalVisto: 2500 + 3000, ...cambios },
});

test.describe('acceso al panel', () => {
  const casos: [string, Firma | null][] = [
    ['sin identificarse', null], ['correo no autorizado', { correo: 'otra@example.com' }], ['firma de otra aplicación', { aud: 'otra' }],
    ['firma de otro equipo', { emisor: 'otro' }], ['firma vencida', { vence: '-1m' }], ['firma falsificada', { ajena: true }],
  ];
  for (const [nombre, firma] of casos) {
    test(`rechaza: ${nombre}`, async ({ request }) => {
      const headers: Record<string, string> = { Origin: origen, ...(firma ? { 'Cf-Access-Jwt-Assertion': await firmar(firma) } : {}) };
      for (const ruta of ['admin/', 'admin/productos/', 'admin/productos/nuevo/', 'admin/opiniones/', 'admin/ventas/', 'admin/clientes/', 'admin/pedidos.csv', 'admin/pedidos/SQ-AAAAAA/', 'admin/api/comprobantes/SQ-AAAAAA/', 'ADMIN/', '%61dmin/']) {
        expect((await request.get(ruta, { headers })).status(), ruta).toBe(403);
      }
      for (const ruta of ['admin/api/productos/', 'admin/api/ventas/', 'admin/api/fotos/', 'admin/api/videos/', 'admin/api/opiniones/', 'admin/api/pedidos/SQ-AAAAAA/']) {
        expect((await request.post(ruta, { headers, data: {} })).status(), ruta).toBe(403);
      }
    });
  }
  test('rechaza cambios enviados desde otra página', async ({ request }) => {
    const headers = { ...(await comoAdmin()), Origin: 'https://otra.example' };
    expect((await request.patch('admin/api/productos/', { headers, data: { slug: 'vaca-pinch-toy', activo: false } })).status()).toBe(403);
    expect((await request.post('api/pedidos/', { headers: { Origin: 'https://otra.example' }, data: {} })).status()).toBe(403);
  });
});

test('cabeceras de seguridad y tamaño máximo de lo que se recibe', async ({ request }) => {
  const r = await request.get('/');
  expect(r.headers()).toMatchObject({ 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'cross-origin-opener-policy': 'same-origin-allow-popups' });
  expect(r.headers()['permissions-policy']).toContain('camera=()');
  const politica = r.headers()['content-security-policy'] ?? (await r.text());
  for (const regla of ["default-src 'self'", "object-src 'none'", "base-uri 'none'"]) expect(politica).toContain(regla);
  // Sin declarar el tamaño (por partes) tampoco se acepta de más.
  const enviar = (kilos: number) => fetch(`${origen}/api/pedidos/`, {
    method: 'POST', headers: { Origin: origen, 'Content-Type': 'application/json', 'CF-Connecting-IP': `198.51.100.${kilos % 250}` }, duplex: 'half',
    body: new ReadableStream({ start(c) { for (let i = 0; i < kilos; i++) c.enqueue(new TextEncoder().encode(' '.repeat(1024))); c.enqueue(new TextEncoder().encode('{}')); c.close(); } }),
  } as RequestInit).then((x) => x.status);
  for (const kilos of [60, 300, 2000]) expect(await enviar(kilos)).toBe(400);
});

test.describe('pedidos', () => {
  test('descuenta existencias una sola vez aunque se repita el envío', async ({ request }) => {
    const antes = (await articulo(request, 'barra-de-chocolate-squishy'))!.existencias;
    const claveUnica = randomUUID();
    const [a, b] = await Promise.all([pedir(request, { claveUnica }), pedir(request, { claveUnica })]);
    expect((await a.json()).pedido.referencia).toBe((await b.json()).pedido.referencia);
    expect((await articulo(request, 'barra-de-chocolate-squishy'))!.existencias).toBe(antes - 1);
  });

  test('no acepta precios, cantidades ni datos alterados', async ({ request }) => {
    expect((await pedir(request, { totalVisto: 100 })).status()).toBe(409);
    expect((await pedir(request, { lineas: [{ id: 'barra-de-chocolate-squishy', cantidad: 999 }], totalVisto: 999 * 2500 + 3000 })).status()).toBe(409);
    expect((await pedir(request, { lineas: [{ id: 'barra-de-chocolate-squishy', cantidad: -1 }], totalVisto: 500 })).status()).toBeGreaterThanOrEqual(400);
    expect((await pedir(request, { lineas: [] , totalVisto: 3000 })).status()).toBe(400);
    expect((await pedir(request, { metodo: 'gratis' })).status()).toBe(400);
    expect((await pedir(request, { datos: { ...datos, telefono: '1' } })).status()).toBe(400);
  });

  test('dos clientes no pueden comprar la misma última unidad', async ({ request }) => {
    const compra = { lineas: [{ id: 'cerezas-squishy', cantidad: 2 }], totalVisto: 10_000 + 3000 }; // hay 3
    const estados = (await Promise.all([pedir(request, compra), pedir(request, compra)])).map((r) => r.status()).sort();
    expect(estados).toEqual([201, 409]);
    expect((await articulo(request, 'cerezas-squishy'))!.existencias).toBe(1);
  });

  test('la portada ordena los más vendidos según las ventas', async ({ request }) => {
    expect((await pedir(request, { lineas: [{ id: 'barra-de-chocolate-squishy', cantidad: 4 }], totalVisto: 9500 + 3000 })).status()).toBe(201);
    const html = await (await request.get('/')).text();
    const vendidos = html.slice(html.indexOf('Los más vendidos'), html.indexOf('Nuevos</h2>'));
    expect(vendidos.match(/producto\/([a-z-]+)\//)![1]).toBe('barra-de-chocolate-squishy');
  });

  test('cada color lleva su cuenta y cancelar la devuelve una vez', async ({ request }) => {
    const r = await pedir(request, { lineas: [{ id: 'oso-gummy-bear-rosa', cantidad: 2 }, { id: 'oso-gummy-bear-celeste', cantidad: 1 }], totalVisto: 7500 + 3000 });
    const { pedido } = await r.json();
    const osos = async () => Promise.all(['rosa', 'celeste', 'amarillo'].map(async (c) => (await articulo(request, `oso-gummy-bear-${c}`))!.existencias));
    expect(await osos()).toEqual([0, 1, 1]);
    const headers = await comoAdmin();
    const cancelar = () => request.post(`admin/api/pedidos/${pedido.referencia}/`, { headers, data: { estado: 'cancelado' } });
    await Promise.all([cancelar(), cancelar()]);
    expect(await osos()).toEqual([2, 2, 1]);
  });

  test('solo se consulta con la clave, y el pago lo confirma la tienda', async ({ request }) => {
    const { pedido } = await (await pedir(request, { metodo: 'transferencia' })).json();
    const ruta = `api/pedidos/${pedido.referencia}/`;
    expect((await request.get(ruta)).status()).toBe(404);
    expect((await request.get(ruta, { headers: { 'X-Clave': randomUUID() } })).status()).toBe(404);
    expect((await (await request.get(ruta, { headers: { 'X-Clave': pedido.claveUnica } })).json()).pedido.estado).toBe('recibido');
    // El comprobante llega por WhatsApp: la página no recibe archivos de pedidos.
    expect((await request.post(`${ruta}comprobante/`, { headers: { Origin: origen, 'X-Clave': pedido.claveUnica }, data: Buffer.from('%PDF-1.4') })).status()).toBe(404);

    const admin = await comoAdmin();
    const cambiar = (estado: string) => request.post(`admin/api/pedidos/${pedido.referencia}/`, { headers: admin, data: { estado } });
    expect((await cambiar('entregado')).status()).toBe(409);
    expect((await cambiar('pago-confirmado')).status()).toBe(409); // el pago es al recibir
    for (const e of ['preparando', 'enviado']) expect((await cambiar(e)).status()).toBe(200);
    expect((await cambiar('entregado')).status()).toBe(409); // falta verificar el depósito
    for (const e of ['pago-confirmado', 'entregado']) expect((await cambiar(e)).status()).toBe(200);
  });

  test('con Forza no se prepara sin pago, y el envío puede pagarse al recibir', async ({ request }) => {
    const { pedido } = await (await pedir(request, { metodo: 'transferencia', totalVisto: 2500, datos: { ...datos, departamento: 'Sacatepéquez', municipio: 'Antigua Guatemala', zona: '' } })).json();
    const headers = await comoAdmin();
    const enviar = (data: unknown) => request.post(`admin/api/pedidos/${pedido.referencia}/`, { headers, data });
    expect((await enviar({ estado: 'preparando' })).status()).toBe(409); // primero se paga
    expect((await enviar({ envio: null, guia: 'GT-0' })).status()).toBe(200); // el cliente paga el envío a Forza
    expect((await enviar({ estado: 'pago-confirmado' })).status()).toBe(200);
    expect((await enviar({ envio: -5 })).status()).toBe(400);
    expect((await enviar({ envio: 4000, guia: 'GT-1' })).status()).toBe(200);
    expect((await enviar({ envio: null })).status()).toBe(400); // un costo ya registrado no se borra
    expect((await enviar({ estado: 'preparando' })).status()).toBe(200);
    const visto = (await (await request.get(`api/pedidos/${pedido.referencia}/`, { headers: { 'X-Clave': pedido.claveUnica } })).json()).pedido;
    expect(visto).toMatchObject({ total: 6500, porConfirmar: false, guia: 'GT-1' });
  });

  test('un pedido para otra persona exige sus datos y admite efectivo o pago previo', async ({ request }) => {
    const otra = { ...datos, recibe: 'Luis Pérez', telefonoRecibe: '4444 1234' };
    expect((await pedir(request, { datos: { ...datos, recibe: '', telefonoRecibe: '' }, metodo: 'transferencia' })).status()).toBe(400);
    expect((await pedir(request, { datos: otra, lineas: [{ id: 'queso-squishy', cantidad: 1 }] })).status()).toBe(201);
    const { pedido } = await (await pedir(request, { datos: otra, metodo: 'transferencia' })).json();
    expect(pedido.datos).toMatchObject({ recibe: 'Luis Pérez', telefonoRecibe: '44441234' });
    const headers = await comoAdmin();
    expect((await request.post(`admin/api/pedidos/${pedido.referencia}/`, { headers, data: { estado: 'preparando' } })).status()).toBe(409);
  });

  test('el horario se valida y llega al panel', async ({ request }) => {
    expect((await pedir(request, { datos: { ...datos, horario: '20-23' } })).status()).toBe(400);
    const linea = { lineas: [{ id: 'mantequilla-squishy', cantidad: 1 }] };
    const { pedido } = await (await pedir(request, { ...linea, datos: { ...datos, horario: '8-12' } })).json();
    const panel = await request.get(`admin/pedidos/${pedido.referencia}/`, { headers: await comoAdmin() });
    expect(await panel.text()).toContain('De 8:00 a. m. a 12:00 p. m.');
  });

  test('Forza contra entrega exige el recargo del 4 % y lo guarda', async ({ request }) => {
    const lejos = { ...datos, departamento: 'Sacatepéquez', municipio: 'Antigua Guatemala', zona: '' };
    expect((await pedir(request, { datos: lejos, totalVisto: 2500 })).status()).toBe(409); // sin recargo no pasa
    const { pedido } = await (await pedir(request, { datos: lejos, totalVisto: 2600 })).json();
    expect(pedido).toMatchObject({ subtotal: 2500, descuento: 0, recargo: 100, total: 2600, porConfirmar: true });
    const headers = await comoAdmin();
    await request.post(`admin/api/pedidos/${pedido.referencia}/`, { headers, data: { envio: 4000 } });
    const visto = (await (await request.get(`api/pedidos/${pedido.referencia}/`, { headers: { 'X-Clave': pedido.claveUnica } })).json()).pedido;
    expect(visto).toMatchObject({ recargo: 100, total: 6600, porConfirmar: false });
  });

  test('la caja sorpresa se vende por monto y sus squishies no se cuentan dos veces', async ({ request, page }) => {
    const { pedido } = await (await pedir(request, { lineas: [{ id: 'caja-sorpresa-100', cantidad: 1 }], totalVisto: 13_000 })).json();
    expect(pedido.total).toBe(13_000);
    const headers = await comoAdmin();
    expect((await request.post('admin/api/ventas/', { headers, data: { id: 'pikachu-squishy', cantidad: 2, paraCaja: true } })).status()).toBe(200);
    await page.setExtraHTTPHeaders({ 'Cf-Access-Jwt-Assertion': await firmar() });
    await page.goto('admin/ventas/');
    await expect(page.getByRole('row').filter({ hasText: 'Pikachu' })).toContainText('Q0');
    await expect(page.getByRole('row').filter({ hasText: 'Caja Sorpresa' })).toContainText('Q100');
    await page.goto(`admin/pedidos/${pedido.referencia}/`);
    await expect(page.getByRole('heading', { name: 'Caja sorpresa' })).toBeVisible();
    // Las cajas son ilimitadas: ni la venta en la página ni la externa ni una cancelación cambian el número.
    expect((await request.post('admin/api/ventas/', { headers, data: { id: 'caja-sorpresa-50', cantidad: 3 } })).status()).toBe(200);
    const quedan = async () => (await page.goto('producto/caja-sorpresa/'), page.locator('input[name="variante"]').first().getAttribute('data-existencias'));
    expect(await quedan()).toBe('1000');
    expect((await request.post(`admin/api/pedidos/${pedido.referencia}/`, { headers, data: { estado: 'cancelado' } })).status()).toBe(200);
    expect(await quedan()).toBe('1000');
    await page.goto('admin/productos/');
    await expect(page.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Caja Sorpresa', exact: true }) })).toContainText('sin límite');
  });

  test('avisa por correo una sola vez, sin datos personales del cliente', async ({ request }) => {
    const correos: { clave?: string; cuerpo: { to: string[]; subject: string; text: string } }[] = [];
    const buzon = createServer((q, s) => {
      let t = '';
      q.on('data', (d) => { t += d; }).on('end', () => { correos.push({ clave: q.headers.authorization, cuerpo: JSON.parse(t) }); s.end('{}'); });
    });
    await new Promise<void>((si) => { buzon.listen(4331, '127.0.0.1', si); });
    try {
      const claveUnica = randomUUID();
      const { pedido } = await (await pedir(request, { claveUnica })).json();
      await pedir(request, { claveUnica });
      await expect.poll(() => correos.length).toBe(1);
      await new Promise((si) => { setTimeout(si, 500); });
      expect(correos).toHaveLength(1);
      expect(correos[0]!.clave).toBe('Bearer clave-falsa');
      expect(correos[0]!.cuerpo).toMatchObject({ to: ['avisos@example.com'], subject: `Pedido nuevo ${pedido.referencia}` });
      expect(correos[0]!.cuerpo.text).toContain('1 × Barra de Chocolate Squishy');
      for (const privado of [datos.nombre, datos.telefono, datos.direccion]) expect(correos[0]!.cuerpo.text).not.toContain(privado);
    } finally { await new Promise((si) => { buzon.close(si); buzon.closeAllConnections(); }); }
  });

  test('rechaza a los robots en pedidos y opiniones', async ({ request }) => {
    const antes = (await articulo(request, 'barra-de-chocolate-squishy'))!.existencias;
    for (const robot of [undefined, '', 5, 'falso-pedido', 'pase-opinion', 'pase-pedido-otra.example', 'x'.repeat(3000)]) {
      expect((await pedir(request, { robot })).status(), String(robot).slice(0, 30)).toBe(403);
    }
    expect((await articulo(request, 'barra-de-chocolate-squishy'))!.existencias).toBe(antes);
    const opinion = { producto: 'cerezas-squishy', nombre: 'Ana', estrellas: '5', texto: 'Muy suaves' };
    for (const extra of [{ robot: '' }, { robot: 'pase-pedido' }]) {
      expect((await request.post('api/opiniones/', { headers: { Origin: origen, 'CF-Connecting-IP': '198.51.100.90' }, multipart: { ...opinion, ...extra } })).status()).toBe(403);
    }
    // Si Cloudflare no responde, la tienda sigue vendiendo.
    expect((await pedir(request, { robot: 'pase-caido', lineas: [{ id: 'perrito-blanco', cantidad: 1 }] })).status()).toBe(201);
  });

  test('comprar desde el navegador con la comprobación contra robots', async ({ page, context }) => {
    const errores = vigilar(page);
    await page.goto('producto/perrito-blanco/');
    await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click();
    await page.getByRole('link', { name: 'Finalizar compra' }).click();
    await page.getByLabel('Nombre completo').fill('Ana López');
    await page.getByLabel('Teléfono').fill('5555 1234');
    await page.getByLabel('Departamento').selectOption('Guatemala');
    await page.getByLabel('Municipio').selectOption('Guatemala');
    await page.locator('#zona').selectOption('10');
    await page.getByLabel('Dirección completa').fill('5a avenida 10-20');
    await page.getByLabel('Referencias para encontrarla').fill('Portón negro');
    await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
    await page.getByRole('button', { name: 'Confirmar pedido' }).click();
    await expect(page.getByRole('heading', { name: 'Gracias, Ana' })).toBeVisible();
    expect(errores).toEqual([]);

    // Sin pase no se envía nada y el cliente sabe qué hacer.
    await context.unroute('https://challenges.cloudflare.com/**');
    await conTurnstile(context, '');
    await page.goto('producto/perrito-blanco/');
    await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click();
    await page.getByRole('link', { name: 'Finalizar compra' }).click();
    await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
    await page.getByRole('button', { name: 'Confirmar pedido' }).click();
    await expect(page.getByText('No pudimos comprobar que eres una persona')).toBeVisible();
    await expect(page).toHaveURL(/checkout/);
  });

  test('limita los intentos repetidos', async ({ request }) => {
    const estados: number[] = [];
    for (let i = 0; i < 14; i++) estados.push((await request.post('api/pedidos/', { headers: { Origin: origen, 'CF-Connecting-IP': '198.51.100.7' }, data: {} })).status());
    expect(estados).toContain(429);
    // Cambiar de dirección dentro de la misma red IPv6 no sirve para evadirlo.
    const v6: number[] = [];
    for (let i = 1; i < 15; i++) v6.push((await request.post('api/pedidos/', { headers: { Origin: origen, 'CF-Connecting-IP': `2001:db8:5:6::${i}` }, data: {} })).status());
    expect(v6).toContain(429);
  });

  test('limita las consultas de pedidos y cuentas sin afectar a otros visitantes', async ({ request }) => {
    const consultar = (ip: string, i: number) => i % 3 === 0 ? request.post('api/mis-pedidos/', { headers: { Origin: origen, 'CF-Connecting-IP': ip }, data: { llaves: [] } })
      : request.get(i % 3 === 1 ? 'api/pedidos/SQ-AAAAAA/' : 'api/cuenta/', { headers: { 'CF-Connecting-IP': ip } });
    const estados: number[] = [];
    for (let i = 0; i < 260 && !estados.includes(429); i++) estados.push((await consultar('198.51.100.77', i)).status());
    expect(estados.length).toBeGreaterThan(100); // el uso normal no se bloquea
    expect(estados.at(-1)).toBe(429);
    expect((await consultar('198.51.100.78', 0)).status()).toBe(200);
  });

  test('una falla de conexión no se confunde con un pedido inexistente', async ({ request, page }) => {
    const hechos = [];
    for (const id of ['platano-jumbo', 'platano-jumbo']) hechos.push((await (await pedir(request, { lineas: [{ id, cantidad: 1 }] })).json()).pedido);
    await page.goto('');
    await page.evaluate((l) => localStorage.setItem('squishiesgt:mis-pedidos', JSON.stringify(l)), hechos.map((p) => ({ ref: p.referencia, clave: p.claveUnica })));
    await page.route(`**/api/pedidos/${hechos[0].referencia}/`, (r) => r.abort());
    await page.goto('mis-pedidos/');
    await expect(page.getByRole('heading', { name: hechos[1].referencia })).toBeVisible(); // los demás sí se ven
    await page.goto(`pedido/?ref=${hechos[0].referencia}&clave=${hechos[0].claveUnica}`);
    await expect(page.getByText('No pudimos cargar tu pedido.')).toBeVisible();
    await expect(page.getByText('No encontramos ese pedido')).toBeHidden();
  });
});

test.describe('panel en el celular', () => {

  test('subir un producto con foto, venderlo, editarlo y ocultarlo', async ({ page, browser }) => {
    const errores = vigilar(page);
    // Solo el administrador lleva la identificación; el cliente entra sin nada.
    await page.setExtraHTTPHeaders({ 'Cf-Access-Jwt-Assertion': await firmar() });
    await page.goto('admin/productos/');
    await page.getByRole('link', { name: 'Agregar producto' }).click();
    await page.getByRole('button', { name: 'Guardar producto' }).click();
    await expect(page.getByRole('alert')).toHaveText('Escriba el nombre del producto.');
    expect(errores.splice(0)).toHaveLength(1); // el 400 esperado

    await page.getByLabel('Nombre', { exact: true }).fill('Pan Tostado');
    await page.getByLabel('Descripción').fill('Pan suave con carita.');
    await page.getByLabel('Categoría').selectOption('comida');
    await page.locator('[data-subir-portada]').setInputFiles('public/brand/personaje.webp');
    await expect(page.locator('[data-portada]')).toHaveAttribute('src', /^\/fotos\/.+-m\.jpg$/);
    await page.getByLabel('Precio en quetzales').fill('45.50');
    await page.getByLabel('Unidades', { exact: true }).fill('4');
    await page.getByLabel('Jumbos').check();
    await page.getByRole('button', { name: 'Guardar producto' }).click();
    await expect(page.getByRole('status')).toContainText('Producto guardado');

    const contexto = await browser.newContext({ baseURL: origen });
    await conTurnstile(contexto);
    const cliente = await contexto.newPage();
    const erroresCliente = vigilar(cliente);
    await cliente.goto('/producto/pan-tostado/');
    await expect(cliente.getByText('Q45.50').first()).toBeVisible();
    const foto = cliente.locator('main img[src^="/fotos/"]').first();
    await expect.poll(() => foto.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
    await cliente.getByRole('button', { name: 'Agregar al carrito', exact: true }).click();
    await expect(cliente.getByRole('dialog')).toBeVisible();
    await cliente.goto('/checkout/');
    await cliente.getByLabel('Nombre completo').fill('Ana López');
    await cliente.getByLabel('Teléfono').fill('5555 1234');
    await cliente.getByLabel('Departamento').selectOption('Guatemala');
    await cliente.getByLabel('Municipio').selectOption('Guatemala');
    await cliente.getByLabel('Zona').selectOption('10');
    await cliente.getByLabel('Dirección completa').fill('5a avenida 10-20');
    await cliente.getByLabel('Referencias para encontrarla').fill('Portón negro');
    await cliente.getByRole('button', { name: /revisar/i }).click();
    await cliente.getByRole('button', { name: /confirmar/i }).click();
    await expect(cliente).toHaveURL(/\/pedido\/\?ref=SQ-/);
    await expect(cliente.getByRole('heading', { name: 'Recibimos tu pedido' })).toBeVisible();
    await expect(cliente.getByText('vista previa', { exact: false })).toHaveCount(0);
    const referencia = new URL(cliente.url()).searchParams.get('ref')!;
    await cliente.goto('/mis-pedidos/');
    await expect(cliente.getByRole('heading', { name: referencia })).toBeVisible();
    await expect(cliente.getByRole('listitem').filter({ hasText: referencia })).toContainText('Pedido recibido');
    expect(await cliente.evaluate(() => JSON.stringify(localStorage))).not.toContain('5a avenida');
    await cliente.getByRole('link', { name: `Ver el pedido ${referencia}` }).click();

    await page.goto('admin/');
    await page.getByRole('link', { name: referencia }).click();
    await page.getByRole('button', { name: 'Preparar pedido' }).click();
    await expect(page.getByRole('button', { name: 'Marcar como enviado' })).toBeVisible();
    await cliente.reload();
    await expect(cliente.locator('[data-pasos] [aria-current]')).toContainText(/prepara/i);

    await page.goto('admin/productos/pan-tostado/');
    await expect(page.getByLabel('Unidades', { exact: true })).toHaveValue('3');
    await page.getByText('Sí, en colores').click();
    await page.getByLabel('Nombre del color').nth(0).fill('Dorado');
    await page.getByLabel('Nombre del color').nth(1).fill('Café');
    await page.getByLabel('Unidades', { exact: true }).nth(1).fill('0');
    await page.getByRole('button', { name: 'Guardar producto' }).click();
    await expect(page.getByRole('status')).toBeVisible();
    await cliente.goto('/producto/pan-tostado/');
    await expect(cliente.getByText('Café', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Ocultar Pan Tostado' }).click();
    await expect(page.getByRole('button', { name: 'Mostrar Pan Tostado' })).toBeVisible();
    expect((await cliente.goto('/producto/pan-tostado/'))!.status()).toBe(404);
    expect(errores).toEqual([]);
    expect(erroresCliente.filter((e) => !e.includes('404'))).toEqual([]);
    await contexto.close();
  });

  test('crear un producto nuevo con varios estilos y unidades propias', async ({ page }) => {
    const errores = vigilar(page);
    await page.setExtraHTTPHeaders({ 'Cf-Access-Jwt-Assertion': await firmar() });
    await page.goto('admin/productos/nuevo/');
    await expect(page.getByRole('button', { name: /^Agregar otro/ })).toBeHidden();
    await page.getByLabel('Nombre', { exact: true }).fill('Gato Dormilón');
    await page.getByLabel('Descripción').fill('Gato suave.');
    await page.getByLabel('Categoría').selectOption('animales');
    await page.locator('[data-subir-portada]').setInputFiles('public/brand/personaje.webp');
    await expect(page.locator('[data-portada]')).toBeVisible();
    await page.getByLabel('Precio en quetzales').fill('30');
    await page.getByText('Sí, en estilos').click();
    await page.getByRole('button', { name: 'Agregar otro estilo' }).click();
    await expect(page.getByLabel('Nombre del estilo')).toHaveCount(3);
    await expect(page.getByLabel('Precio en quetzales').nth(2)).toHaveValue('30'); // copia el precio
    await page.getByRole('button', { name: 'Guardar producto' }).click();
    await expect(page.getByRole('alert')).toHaveText('Escriba el nombre de cada estilo.');
    for (const [i, [nombre, unidades]] of ([['Con gorro', '4'], ['Con moño', '0'], ['Con lentes', '7']] as const).entries()) {
      await page.getByLabel('Nombre del estilo').nth(i).fill(nombre);
      await page.getByLabel('Unidades', { exact: true }).nth(i).fill(unidades);
    }
    await page.locator('[data-variantes] input[type=file]').nth(2).setInputFiles('public/brand/personaje.webp');
    await expect(page.getByRole('button', { name: 'Quitar foto' })).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('button', { name: 'Guardar producto' }).click();
    await expect(page.getByRole('status')).toContainText('Producto guardado');
    await expect(page.getByRole('listitem').filter({ hasText: 'Gato Dormilón' })).toContainText('Con gorro 4, Con moño agotado, Con lentes 7');

    await page.goto('producto/gato-dormilon/');
    await expect(page.getByRole('group', { name: /^estilo$/i })).toBeVisible();
    await page.getByText('Con moño', { exact: true }).click();
    await expect(page.locator('[data-agregar="gato-dormilon-con-mono"]')).toHaveText('Agotado');
    await page.getByText('Con lentes', { exact: true }).click();
    await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click();
    await expect(page.locator('[data-lineas]').first()).toContainText('Gato Dormilón, Con lentes');

    await page.goto('admin/');
    await page.getByRole('button', { name: 'Compartir' }).click();
    await expect(page.getByRole('dialog', { name: 'Comparta su tienda' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    // Volver a uno solo pide confirmación antes de quitar los demás.
    await page.goto('admin/productos/gato-dormilon/');
    await expect(page.getByRole('radio', { name: 'Sí, en estilos' })).toBeChecked();
    page.once('dialog', (d) => void d.dismiss());
    await page.getByText('No, es uno solo').click();
    await expect(page.getByLabel('Nombre del estilo')).toHaveCount(3);
    await expect(page.getByRole('radio', { name: 'Sí, en estilos' })).toBeChecked();
    expect(errores).toEqual([]);
  });

  test('una opinión con foto se publica solo al aprobarla', async ({ page, browser }) => {
    const errores = vigilar(page);
    const contexto = await browser.newContext({ baseURL: origen });
    await conTurnstile(contexto);
    const cliente = await contexto.newPage();
    await cliente.goto('/producto/cerezas-squishy/');
    await cliente.locator('label[for="estrella-5"]').click();
    await cliente.getByLabel('Tu nombre').fill('Lucía');
    await cliente.getByLabel('Tu comentario').fill('<b>Muy suaves</b>');
    await cliente.getByLabel('Foto (opcional)').setInputFiles('public/brand/personaje.webp');
    await cliente.getByRole('button', { name: 'Enviar comentario' }).click();
    await expect(cliente.getByText('Lo publicaremos después de revisarlo.')).toBeVisible();
    await cliente.reload();
    await expect(cliente.getByText('Todavía no hay opiniones')).toBeVisible();

    await page.setExtraHTTPHeaders({ 'Cf-Access-Jwt-Assertion': await firmar() });
    await page.goto('admin/opiniones/');
    await page.getByRole('button', { name: 'Publicar' }).click();
    await expect(page.getByRole('button', { name: 'Ocultar' })).toBeVisible();
    await cliente.reload();
    await expect(cliente.getByText('<b>Muy suaves</b>')).toBeVisible();
    await expect(cliente.getByText('5.0 de 5, 1 opinión')).toBeVisible();
    const foto = cliente.getByAltText('Foto de Lucía');
    await foto.scrollIntoViewIfNeeded();
    await expect.poll(() => foto.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);

    page.on('dialog', (d) => void d.accept());
    await page.getByRole('button', { name: 'Eliminar' }).click();
    await expect(page.getByText('Todavía no hay opiniones.')).toBeVisible();
    expect((await cliente.request.get((await foto.getAttribute('src'))!)).status()).toBe(404);
    expect(errores).toEqual([]);
    await contexto.close();
  });

  test('sube un video, lo entrega por partes y ofrece avisar cuando se agota', async ({ page, request }) => {
    const headers = await comoAdmin();
    await page.setExtraHTTPHeaders({ 'Cf-Access-Jwt-Assertion': headers['Cf-Access-Jwt-Assertion'] });
    await page.goto('admin/productos/mango-squishy/');
    const contenido = Buffer.from('\0\0\0\x14ftypisom avc1 +14.6349-090.5069/ 0123456789', 'latin1');
    await page.locator('[data-subir-video]').setInputFiles({ name: 'v.mp4', mimeType: 'video/mp4', buffer: contenido });
    await expect(page.locator('[data-video]')).toHaveAttribute('src', /^\/videos\/.+\.mp4$/);
    await page.getByRole('button', { name: 'Guardar producto' }).click();
    await expect(page.getByRole('status')).toContainText('Producto guardado');
    expect((await request.post('admin/api/videos/', { headers, multipart: { video: { name: 'v.mp4', mimeType: 'video/mp4', buffer: Buffer.from('<script>') } } })).status()).toBe(400);

    expect((await request.post('admin/api/ventas/', { headers, data: { id: 'mango-squishy', cantidad: 12 } })).status()).toBe(200);
    await page.goto('producto/mango-squishy/');
    const video = (await page.locator('main video').getAttribute('src'))!;
    const parte = await request.get(video, { headers: { Range: 'bytes=4-7' } });
    expect([parte.status(), await parte.text(), parte.headers()['content-range']]).toEqual([206, 'ftyp', `bytes 4-7/${contenido.length}`]);
    expect((await request.get(video, { headers: { Range: 'bytes=999-' } })).status()).toBe(416);
    expect(await (await request.get(video)).text()).toContain('+00.0000-000.0000/');
    const avisar = page.getByRole('link', { name: 'Avísame cuando haya' });
    await expect(avisar).toBeVisible();
    expect(new URL((await avisar.getAttribute('href'))!).searchParams.get('text')).toBe('Hola, por favor avísame cuando vuelva a haber Mango Squishy.');
    await page.goto('producto/vaca-pinch-toy/');
    await expect(page.getByRole('link', { name: 'Avísame cuando haya' })).toBeHidden();
  });

  test('una venta hecha mientras se edita no se pierde', async ({ request }) => {
    const headers = await comoAdmin();
    const a = (await articulo(request, 'barra-de-chocolate-squishy'))!;
    await pedir(request);
    const r = await request.post('admin/api/productos/', { headers, data: {
      slug: 'barra-de-chocolate-squishy', nombre: 'Barra de Chocolate Squishy', descripcion: 'Suave.', categoria: 'comida', tipos: ['espuma'], portada: 'productos/chocolate.webp',
      activo: true, destacado: true, nuevo: false, totales: null, totalesAntes: null,
      variantes: [{ id: a.id, nombre: '', precio: 2500, existencias: a.existencias + 10, existenciasAntes: a.existencias, fotos: ['productos/chocolate.webp'] }],
    } });
    expect(r.status()).toBe(200);
    expect((await articulo(request, a.id))!.existencias).toBe(a.existencias + 10 - 1);
  });

  test('una venta externa descuenta unidades y nunca deja menos de cero', async ({ request, page }) => {
    const headers = await comoAdmin();
    const vender = async (id: string, cantidad: unknown) => (await request.post('admin/api/ventas/', { headers, data: { id, cantidad } })).status();
    const vaca = (await articulo(request, 'vaca-pinch-toy'))!.existencias;
    expect(await vender('vaca-pinch-toy', vaca + 1)).toBe(409);
    for (const mala of [0, -1, 1.5, '1']) expect(await vender('vaca-pinch-toy', mala)).toBe(400);
    expect(await vender('no-existe', 1)).toBe(409);
    expect((await articulo(request, 'vaca-pinch-toy'))!.existencias).toBe(vaca);
    // Dos teléfonos a la vez no venden la misma última unidad.
    expect((await Promise.all([vender('vaca-pinch-toy', vaca), vender('vaca-pinch-toy', vaca)])).sort()).toEqual([200, 409]);
    expect((await articulo(request, 'vaca-pinch-toy'))!.existencias).toBe(0);

    // De los osos se descuenta solo el color vendido.
    const [rosa, celeste] = [(await articulo(request, 'oso-gummy-bear-rosa'))!.existencias, (await articulo(request, 'oso-gummy-bear-celeste'))!.existencias];
    await page.setExtraHTTPHeaders({ 'Cf-Access-Jwt-Assertion': await firmar() });
    await page.goto('admin/productos/');
    const fila = page.getByRole('listitem').filter({ hasText: 'Oso Gummy Bear' });
    await fila.getByText('Registrar venta externa').click();
    await fila.getByRole('combobox').selectOption('oso-gummy-bear-celeste');
    await fila.getByLabel('Unidades vendidas').fill('2');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await fila.getByRole('button', { name: 'Descontar' }).click();
    await expect(page.getByRole('status')).toContainText('Venta registrada');
    expect((await articulo(request, 'oso-gummy-bear-celeste'))!.existencias).toBe(celeste - 2);
    expect((await articulo(request, 'oso-gummy-bear-rosa'))!.existencias).toBe(rosa);
    await expect(fila).toContainText('Celeste agotado');
  });

  test('oferta, preventa, costo privado, ventas y archivo para Excel', async ({ page, request }) => {
    const errores = vigilar(page);
    await page.setExtraHTTPHeaders({ 'Cf-Access-Jwt-Assertion': await firmar() });
    await page.goto('admin/productos/fresa-squishy/');
    await page.getByLabel('Precio en quetzales').fill('230');
    await page.getByLabel('Precio anterior').fill('200');
    await page.getByRole('button', { name: 'Guardar producto' }).click();
    await expect(page.getByRole('alert')).toContainText('mayor que el actual');
    errores.splice(0);
    await page.getByLabel('Precio anterior').fill('260');
    await page.getByLabel(/Costo para usted/).fill('100');
    await page.getByLabel('Suavidad').selectOption('2');
    await page.getByLabel(/Tamaño en centímetros/).fill('grande');
    await page.getByRole('button', { name: 'Guardar producto' }).click();
    await expect(page.getByRole('alert')).toContainText('Escriba el tamaño en centímetros');
    errores.splice(0);
    await page.getByLabel(/Tamaño en centímetros/).fill('7,5 cm');
    await page.getByLabel(/Preventa/).fill('15 de febrero');
    await page.getByRole('button', { name: 'Guardar producto' }).click();
    await expect(page.getByRole('status')).toContainText('Producto guardado');
    await page.goto('admin/productos/fresa-squishy/');
    await expect(page.getByLabel(/Costo para usted/)).toHaveValue('100');
    await expect(page.getByLabel('Precio anterior')).toHaveValue('260');
    await expect(page.getByLabel(/Tamaño en centímetros/)).toHaveValue('7.5');
    await page.goto('producto/fresa-squishy/');
    await expect(page.getByText('Tamaño: 7.5 cm')).toBeVisible();
    await page.goto('producto/mango-squishy/');
    await expect(page.getByText('Tamaño:')).toHaveCount(0); // sin medida no se muestra nada

    const publica = await (await request.get('producto/fresa-squishy/')).text();
    for (const x of ['Q260', '15 de febrero', 'Suave']) expect(publica).toContain(x);
    const enCatalogo = (await articulo(request, 'fresa-squishy'))!;
    expect(enCatalogo).toMatchObject({ precio: 23_000, preventa: '15 de febrero' });
    expect(enCatalogo).not.toHaveProperty('costo');

    // El envío se cobra siempre: un total sin él no coincide con el servidor.
    const lineas = [{ id: 'fresa-squishy', cantidad: 1 }];
    expect((await pedir(request, { lineas, totalVisto: 23_000 })).status()).toBe(409);
    const { pedido } = await (await pedir(request, { lineas, totalVisto: 26_000 })).json();
    expect(pedido).toMatchObject({ envio: 3000, total: 26_000 });
    expect(pedido.lineas[0].preventa).toBe('15 de febrero');

    await page.goto('admin/ventas/');
    const fila = page.getByRole('row').filter({ hasText: 'Fresa' });
    await expect(fila).toContainText('Q230');
    await expect(fila).toContainText('Q130');
    await page.goto(`admin/pedidos/${pedido.referencia}/`);
    const aviso = new URL((await page.getByRole('link', { name: 'Avisar por WhatsApp' }).getAttribute('href'))!);
    expect(aviso.pathname).toBe('/50255551234');
    expect(aviso.searchParams.get('text')).toContain(pedido.referencia);
    const csv = await request.get('admin/pedidos.csv', { headers: await comoAdmin() });
    expect(csv.headers()['content-disposition']).toContain('pedidos-squishgt.csv');
    expect(await csv.text()).toContain(pedido.referencia);
    expect(errores).toEqual([]);
  });

  test('separar un total compartido después de una venta', async ({ request }) => {
    const color = (id: string, nombre: string, existencias: number) => ({ id: `oso-gummy-bear-${id}`, nombre, precio: 2500, existencias, existenciasAntes: 3, fotos: [`productos/oso-gummy-${id}.webp`] });
    const base = { slug: 'oso-gummy-bear', nombre: 'Oso Gummy Bear', descripcion: 'Oso.', categoria: 'animales', tipos: ['needoh'], portada: 'productos/oso-gummy.webp', activo: true, destacado: true };
    const headers = await comoAdmin();
    const colores = [color('rosa', 'Rosa', 0), color('celeste', 'Celeste', 0), color('amarillo', 'Amarillo', 0)];
    expect((await request.post('admin/api/productos/', { headers, data: { ...base, totales: 5, totalesAntes: null, variantes: colores } })).status()).toBe(200);
    await pedir(request, { lineas: [{ id: 'oso-gummy-bear-rosa', cantidad: 2 }], totalVisto: 5000 + 3000 });
    expect((await articulo(request, 'oso-gummy-bear-celeste'))!.existencias).toBe(3);
    const r = await request.post('admin/api/productos/', { headers, data: { ...base, totales: null, totalesAntes: 3, variantes: [color('rosa', 'Rosa', 1), color('celeste', 'Celeste', 2), color('amarillo', 'Amarillo', 0)] } });
    expect(r.status()).toBe(200);
    expect((await articulo(request, 'oso-gummy-bear-rosa'))!.existencias).toBe(1);
    expect((await articulo(request, 'oso-gummy-bear-celeste'))!.existencias).toBe(2);
    expect((await articulo(request, 'oso-gummy-bear-amarillo'))!.existencias).toBe(0);
  });

  test('cancelar devuelve unidades aunque el producto se llame parecido a la caja sorpresa', async ({ request }) => {
    const headers = await comoAdmin();
    const variante = (nombre: string) => ({ id: '', nombre, precio: 2500, existencias: 0, existenciasAntes: 0, fotos: ['productos/oso-gummy.webp'] });
    const r = await request.post('admin/api/productos/', { headers, data: { slug: '', nombre: 'Caja Sorpresa Navidad', descripcion: 'Edición especial.', categoria: 'objetos', tipos: [], portada: 'productos/oso-gummy.webp', activo: true, totales: 4, variantes: [variante('Rojo'), variante('Verde')] } });
    const { slug } = await r.json();
    const id = `${slug}-rojo`;
    const { pedido } = await (await pedir(request, { lineas: [{ id, cantidad: 2 }], totalVisto: 5000 + 3000 })).json();
    expect((await articulo(request, id))!.existencias).toBe(2);
    expect((await request.post(`admin/api/pedidos/${pedido.referencia}/`, { headers, data: { estado: 'cancelado' } })).status()).toBe(200);
    expect((await articulo(request, id))!.existencias).toBe(4);
  });

  test('las opiniones sin revisar tienen un tope', async ({ request }) => {
    const estados = new Set<number>();
    for (let i = 0; i < 102; i++) estados.add((await request.post('api/opiniones/', { headers: { Origin: origen, 'CF-Connecting-IP': `192.0.2.${i}` }, multipart: { robot: 'pase-opinion', producto: 'cerezas-squishy', nombre: 'Ana', estrellas: '5', texto: 'Muy suaves' } })).status());
    expect([...estados]).toEqual([201, 503]);
  });

  for (const ruta of ['admin/', 'admin/productos/', 'admin/ventas/', 'admin/productos/oso-gummy-bear/']) {
    test(`no se desborda: ${ruta}`, async ({ page }) => {
      await page.setExtraHTTPHeaders({ 'Cf-Access-Jwt-Assertion': await firmar() });
      await page.goto(ruta);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  }
});
