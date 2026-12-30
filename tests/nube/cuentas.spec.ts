import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { devices, expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { importPKCS8, SignJWT } from 'jose';

const origen = 'http://localhost:4330';
interface Correo { to: string[]; from: string; subject: string; text: string; html?: string; headers?: Record<string, string> }
const correos: Correo[] = [];
const empujes: { url: string; firma: string }[] = [];
let falla = false;

/** Imitan a Turnstile, al servicio de correo y al de notificaciones. */
const robot = createServer((q, s) => {
  let t = '';
  q.on('data', (d) => { t += d; }).on('end', () => {
    const [marca, action] = (JSON.parse(t) as { response: string }).response.split('-');
    s.setHeader('Content-Type', 'application/json');
    s.end(JSON.stringify({ success: marca === 'pase', action, hostname: 'localhost' }));
  });
});
let sinDominio = false;
const buzon = createServer((q, s) => {
  let t = '';
  q.on('data', (d) => { t += d; }).on('end', () => {
    if (falla) { s.statusCode = 429; s.end('{}'); return; }
    const van = [JSON.parse(t)].flat() as Correo[];
    if (sinDominio && !van[0]!.from.includes('onboarding@resend.dev')) { s.statusCode = 403; s.end(JSON.stringify({ message: 'The example.com domain is not verified.' })); return; }
    correos.push(...van);
    s.end('{}');
  });
});
const empuje = createServer((q, s) => { q.resume(); empujes.push({ url: q.url ?? '', firma: q.headers.authorization ?? '' }); s.statusCode = q.url === '/cerrado' ? 410 : 201; s.end(); });
const abrir = (s: Server, puerto: number) => new Promise<void>((si) => { s.listen(puerto, '127.0.0.1', si); });
const cerrar = (s: Server) => new Promise<void>((si) => { s.close(() => si()); s.closeAllConnections(); });
test.beforeAll(() => Promise.all([abrir(robot, 4332), abrir(buzon, 4331), abrir(empuje, 4333)]));
test.afterAll(() => Promise.all([robot, buzon, empuje].map(cerrar)));
test.beforeEach(async ({ context }) => {
  correos.length = empujes.length = 0;
  falla = sinDominio = false;
  await context.route('https://challenges.cloudflare.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: "window.turnstile = { render: (c, o) => { setTimeout(() => o.callback('pase-' + o.action), 50); return 'w'; }, remove() {} };" }));
});

let ip = 0;
const enviar = (r: APIRequestContext, url: string, data: unknown) => r.post(url, { headers: { Origin: origen, 'CF-Connecting-IP': `198.18.0.${++ip}` }, data });
const cuenta = (r: APIRequestContext, data: Record<string, unknown>) => enviar(r, 'api/cuenta/', data);
const datosDe = async (r: APIRequestContext) => ((await (await r.get('api/cuenta/')).json()) as { cuenta: { puntos: number; foto: string; nombre: string; avisos: boolean; movimientos: unknown[] } | null }).cuenta;
const codigoDe = (correo: string) => correos.findLast((c) => c.to[0] === correo && /código/.test(c.subject))!.subject.slice(0, 6);
const admin = async () => ({ Origin: origen, 'Cf-Access-Jwt-Assertion': await new SignJWT({ email: 'admin@example.com' }).setProtectedHeader({ alg: 'RS256', kid: 'pruebas' }).setIssuer('https://pruebas.cloudflareaccess.com').setAudience('panel-de-pruebas').setExpirationTime('1h').sign(await importPKCS8(readFileSync('tests/nube/.local/llave.pem', 'utf8'), 'RS256')) });
async function entrar(r: APIRequestContext, correo: string, avisos = false) {
  expect((await cuenta(r, { accion: 'codigo', correo, robot: 'pase-cuenta' })).status()).toBe(200);
  const s = await cuenta(r, { accion: 'entrar', correo, codigo: codigoDe(correo), avisos });
  expect(s.status()).toBe(200);
}
const datos = { nombre: 'Ana López', telefono: '55551234', correo: '', departamento: 'Guatemala', municipio: 'Guatemala', zona: '10', direccion: '5a avenida 10-20', referencias: 'Portón negro' };
const pedir = (r: APIRequestContext, id: string, cantidad: number, totalVisto: number, conPuntos = false) => enviar(r, 'api/pedidos/', { robot: 'pase-pedido', claveUnica: randomUUID(), metodo: 'contra-entrega', datos, lineas: [{ id, cantidad }], totalVisto, conPuntos });
const estado = async (r: APIRequestContext, ref: string, ...pasos: string[]) => { for (const e of pasos) expect((await r.post(`admin/api/pedidos/${ref}/`, { headers: await admin(), data: { estado: e } })).status(), e).toBe(200); };
const sinDesborde = async (p: Page) => expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

test('entra desde el inicio con su correo, elige su Zoe y cierra sesión', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  await page.goto('');
  await sinDesborde(page);
  await page.getByLabel('Tu correo').fill('Ana@Example.com');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByText('Enviamos un código a')).toBeVisible();
  expect(correos[0]!.from).toContain('avisos@example.com');
  await page.getByLabel('Código de 6 números').fill(codigoDe('ana@example.com'));
  await expect(page).toHaveURL(/\/cuenta\/$/);
  await expect(page.locator('[data-cuenta]')).toContainText('0 puntos');
  await expect(page.locator('[data-falta]')).toHaveText('Te faltan 500 puntos para un squishy gratis');
  // La base guarda «saluda», una foto que ya no existe: se muestra la inicial.
  await expect(page.locator('[data-cuenta] [data-mi-foto]')).toHaveAttribute('src', '/zoe/mono.webp');
  await expect(page.getByText('Todavía no tienes pedidos.')).toBeVisible();
  await expect(page.getByLabel('Nombre')).toBeHidden();
  await sinDesborde(page);
  await page.getByRole('button', { name: 'Editar perfil' }).click();
  await expect(page.getByRole('radio', { name: 'Zoe con moño', exact: true })).toBeChecked();
  await page.getByLabel('Nombre').fill('Ana');
  await page.getByRole('radio', { name: 'Zoe con corona', exact: true }).check({ force: true });
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Perfil guardado.')).toBeVisible();
  const foto = page.locator('header').getByRole('link', { name: 'Mi cuenta' });
  await expect(foto.locator('img')).toHaveAttribute('src', '/zoe/reina.webp');
  await page.goto('');
  await expect(page.getByRole('heading', { name: 'Hola, Ana' })).toBeVisible();
  await expect(page.locator('[data-club] [data-mi-foto]')).toHaveAttribute('src', '/zoe/reina.webp');
  // Su foto reemplaza a «Mi cuenta» y queda hasta la derecha, también en pantallas angostas.
  await expect(foto).toHaveCount(1);
  await expect(foto.locator('img')).toHaveAttribute('src', '/zoe/reina.webp');
  for (const ancho of [320, 360, 390, 768, 1280]) {
    await page.setViewportSize({ width: ancho, height: 844 });
    await sinDesborde(page);
    const [f, c] = [await foto.boundingBox(), await page.getByRole('button', { name: 'Abrir carrito' }).boundingBox()];
    expect(f!.x, String(ancho)).toBeGreaterThanOrEqual(c!.x + c!.width);
    expect(f!.x + f!.width, String(ancho)).toBeLessThanOrEqual(ancho);
  }
  const [galleta] = await page.context().cookies();
  expect(galleta).toMatchObject({ name: '__Host-squishgt', httpOnly: true, secure: true, sameSite: 'Lax' });
  await page.goto('cuenta/');
  await page.getByRole('button', { name: 'Editar perfil' }).click();
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByLabel('Tu correo')).toBeVisible();
  await expect(foto.locator('img')).toHaveCount(0);
  expect(await datosDe(page.request)).toBeNull();
  expect(errores).toEqual([]);
});

test('el código vence tras cinco intentos, sirve una vez y no se pide en exceso', async ({ request, playwright }) => {
  const correo = 'codigo@example.com';
  expect((await cuenta(request, { accion: 'codigo', correo, robot: 'pase-pedido' })).status()).toBe(403);
  expect((await cuenta(request, { accion: 'codigo', correo, robot: 'pase-cuenta' })).status()).toBe(200);
  expect((await cuenta(request, { accion: 'codigo', correo, robot: 'pase-cuenta' })).status()).toBe(429);
  const bueno = codigoDe(correo);
  const malo = bueno === '000000' ? '000001' : '000000';
  await Promise.all(Array.from({ length: 5 }, () => cuenta(request, { accion: 'entrar', correo, codigo: malo })));
  expect((await cuenta(request, { accion: 'entrar', correo, codigo: bueno })).status()).toBe(400);

  const otro = 'una-vez@example.com';
  await entrar(request, otro);
  const ajeno = await playwright.request.newContext({ baseURL: `${origen}/` });
  expect((await cuenta(ajeno, { accion: 'entrar', correo: otro, codigo: codigoDe(otro) })).status()).toBe(400);
  expect((await cuenta(ajeno, { accion: 'guardar', nombre: 'X', foto: 'sol' })).status()).toBe(401);
  await ajeno.dispose();
  expect((await cuenta(request, { accion: 'guardar', nombre: 'Ana', foto: '../sol' })).status()).toBe(400);
  expect((await request.post('api/cuenta/', { headers: { Origin: 'https://otra.example' }, data: { accion: 'salir' } })).status()).toBe(403);
});

test('los puntos se ganan al recibir y pagan todos los productos o ninguno', async ({ page, request, playwright }) => {
  expect((await pedir(request, 'bun-sorpresa', 1, 3000, true)).status()).toBe(401); // sin cuenta
  await entrar(request, 'puntos@example.com');
  expect((await pedir(request, 'bun-sorpresa', 1, 3000, true)).status()).toBe(409); // no alcanzan
  // Q600 con 5 % menos son 570, que por pasar de Q250 dan 712 puntos; todavía no se ganan.
  const { pedido } = await (await pedir(request, 'caja-sorpresa-150', 4, 57_000 + 3000)).json();
  expect(pedido.cuenta).toBeUndefined();
  expect((await datosDe(request))!.puntos).toBe(0);
  await estado(request, pedido.referencia, 'preparando', 'enviado', 'entregado');
  expect((await datosDe(request))!.puntos).toBe(712);

  // Dos canjes a la vez: solo alcanza para uno.
  const r = await Promise.all([pedir(request, 'bun-sorpresa', 1, 3000, true), pedir(request, 'bun-sorpresa', 1, 3000, true)]);
  expect(r.map((x) => x.status()).sort()).toEqual([201, 409]);
  const canje = (await r.find((x) => x.status() === 201)!.json()).pedido;
  expect(canje).toMatchObject({ canje: 2500, total: 3000 });
  expect((await datosDe(request))!.puntos).toBe(212);
  await estado(request, canje.referencia, 'cancelado');
  expect((await datosDe(request))!.puntos).toBe(712);

  // Los premios dicen cuánto falta para cada squishy, o que ya se puede canjear.
  await page.context().addCookies((await request.storageState()).cookies);
  await page.goto('cuenta/');
  await expect(page.locator('[data-falta]')).toHaveText('¡Ya puedes llevarte un squishy gratis!');
  await page.locator('[data-cuenta]').getByRole('link', { name: 'Canjear puntos' }).click();
  await expect(page.locator('[data-tengo]')).toHaveText('712 puntos');
  await expect(page.locator('[data-premios] li', { hasText: 'Bun Sorpresa' })).toContainText('Ya puedes canjearlo');
  await expect(page.locator('[data-premios] li', { hasText: 'Vaca Pinch Toy' })).toContainText('Te faltan 788');
  // Todo el catálogo, de menor a mayor.
  const costos = await page.locator('[data-premios] progress').evaluateAll((l) => l.map((x) => (x as HTMLProgressElement).max));
  expect(costos.length).toBeGreaterThan(35);
  expect(costos).toEqual([...costos].sort((x, y) => x! - y!));
  await expect(page.locator('header nav:visible').getByRole('link', { name: 'Canjear puntos' })).toHaveAttribute('aria-current', 'page');
  const sinCuenta = await playwright.request.newContext({ baseURL: `${origen}/` });
  expect((await sinCuenta.get('premios/', { maxRedirects: 0 })).headers().location).toBe('/cuenta/');
  expect(await (await sinCuenta.get('')).text()).not.toContain('Canjear </span>');
  await sinCuenta.dispose();
  await sinDesborde(page);

  // El panel muestra cada cuenta con sus puntos y pedidos, y el buscador no trata % como comodín.
  const panel = await playwright.request.newContext({ baseURL: `${origen}/`, extraHTTPHeaders: await admin() });
  const clientes = async (buscar: string) => (await panel.get(`admin/clientes/?buscar=${encodeURIComponent(buscar)}`)).text();
  const ficha = await clientes('PUNTOS@');
  expect(ficha).toContain('puntos@example.com');
  expect(ficha).toContain('712 puntos');
  expect(ficha).toContain('2 pedidos');
  expect(ficha).toContain(`/admin/pedidos/${pedido.referencia}/`);
  for (const nada of ['%', '_', "' OR 1=1 --", '<b>x</b>']) {
    const vacio = await clientes(nada);
    expect(vacio, nada).toContain('Ninguna cuenta coincide');
    expect(vacio).not.toContain('<b>x</b>');
  }
  await page.setExtraHTTPHeaders(await admin());
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('admin/clientes/');
  await expect(page.getByRole('link', { name: 'Clientes' })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('[data-clientes] li', { hasText: 'puntos@example.com' })).toBeVisible();
  await sinDesborde(page);
  await page.setExtraHTTPHeaders({});
  await panel.dispose();

  // En la página: si alcanzan, los productos quedan pagados y solo se cobra el envío.
  await page.context().addCookies((await request.storageState()).cookies);
  await page.goto('producto/bun-sorpresa/');
  await page.getByRole('button', { name: /Agregar/ }).first().click();
  await page.goto('checkout/');
  await expect(page.locator('[data-puntos]')).toContainText('Tienes 712 puntos y los productos de este pedido cuestan 500 puntos');
  await page.getByLabel('Pagar todos los productos con mis puntos').check();
  for (const [k, v] of Object.entries({ nombre: datos.nombre, telefono: datos.telefono, direccion: datos.direccion, referencias: datos.referencias })) await page.locator(`#${k}`).fill(v);
  await page.locator('#departamento').selectOption('Guatemala');
  await page.locator('#municipio').selectOption('Guatemala');
  await page.locator('#zona').selectOption('10');
  await sinDesborde(page);
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page).toHaveURL(/\/pedido\//);
  await expect(page.getByText('Pagado con 500 puntos')).toBeVisible();
  expect((await datosDe(request))!.puntos).toBe(212);
  const mios = async (r: APIRequestContext, llaves: unknown = []) => ((await (await enviar(r, 'api/mis-pedidos/', { llaves })).json()) as { pedidos: { referencia: string; claveUnica: string }[] }).pedidos;
  const suyos = await mios(request);
  expect(suyos).toHaveLength(3);
  // Sin sesión hace falta la clave secreta de cada pedido.
  const { referencia: ref, claveUnica: clave } = suyos[0]!;
  const ajeno = await playwright.request.newContext({ baseURL: `${origen}/` });
  expect(await mios(ajeno, [{ ref, clave: randomUUID() }, { ref }, null, 'x'])).toEqual([]);
  expect((await mios(ajeno, [{ ref, clave }])).map((p) => p.referencia)).toEqual([ref]);
  await ajeno.dispose();

  // Devolver el primero quita lo ganado.
  // Simula una compra entregada con otra regla de puntos: se quita lo que se dio, no lo que daría hoy.
  conBase((b) => { b.prepare("UPDATE movimientos SET cantidad = 40 WHERE motivo = 'compra' AND referencia = ?").run(pedido.referencia); });
  await estado(request, pedido.referencia, 'devuelto');
  expect((await datosDe(request))!.puntos).toBe(172);
  expect((await cuenta(request, { accion: 'eliminar' })).status()).toBe(200);
  expect(await datosDe(request)).toBeNull();
  await page.goto(`pedido/?ref=${pedido.referencia}&clave=${pedido.claveUnica}`);
  await expect(page.getByText(pedido.referencia).first()).toBeVisible();
});

/** Abre la base de datos local de las pruebas. */
function conBase<T>(usar: (db: DatabaseSync) => T): T {
  const carpeta = '.cloudflare/state/v3/d1/miniflare-D1DatabaseObject';
  const db = new DatabaseSync(`${carpeta}/${readdirSync(carpeta).find((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite')}`);
  db.exec('PRAGMA busy_timeout = 3000');
  try { return usar(db); } finally { db.close(); }
}
/** Simula que pasó el tiempo desde el último cambio de un pedido. */
const envejecer = (ref: string, dias: number) => conBase((db) =>
  expect(db.prepare('UPDATE historial SET fecha = datetime(fecha, ?) WHERE referencia = ?').run(`-${dias} days`, ref).changes).toBeGreaterThan(0));

test('un pedido sin atender se borra a los 5 días y devuelve unidades y puntos', async ({ page, request }) => {
  await entrar(request, 'vencido@example.com');
  const caja = (await (await pedir(request, 'caja-sorpresa-150', 4, 60_000)).json()).pedido;
  await estado(request, caja.referencia, 'preparando', 'enviado', 'entregado');
  const unidades = () => conBase((db) => Number(db.prepare("SELECT COALESCE(p.existencias_totales, v.existencias) AS n FROM variantes v JOIN productos p ON p.slug = v.producto WHERE v.id = 'bun-sorpresa'").get()!.n));
  const antes = unidades();
  const vence = (await (await pedir(request, 'bun-sorpresa', 1, 3000, true)).json()).pedido;
  const atendido = (await (await pedir(request, 'bun-sorpresa', 1, 5500)).json()).pedido;
  await estado(request, atendido.referencia, 'preparando');
  expect((await datosDe(request))!.puntos).toBe(212);
  expect(unidades()).toBe(antes - 2);
  await page.setExtraHTTPHeaders({ 'Cf-Access-Jwt-Assertion': (await admin())['Cf-Access-Jwt-Assertion'] });

  envejecer(vence.referencia, 4.9);
  envejecer(atendido.referencia, 30);
  await page.goto('admin/');
  await expect(page.getByRole('listitem').filter({ hasText: vence.referencia })).toContainText('Se borra el');
  await expect(page.getByRole('listitem').filter({ hasText: atendido.referencia })).not.toContainText('Se borra el');
  await sinDesborde(page);

  envejecer(vence.referencia, 0.2);
  await page.reload();
  await expect(page.getByText(atendido.referencia)).toBeVisible();
  await expect(page.getByText(vence.referencia)).toHaveCount(0);
  expect((await request.get(`admin/pedidos/${vence.referencia}/`, { headers: await admin() })).status()).toBe(404);
  expect((await request.get(`admin/pedidos/${caja.referencia}/`, { headers: await admin() })).status()).toBe(200);
  expect((await datosDe(request))!.puntos).toBe(712);
  expect(unidades()).toBe(antes - 1);

  await estado(request, atendido.referencia, 'cancelado');
  await estado(request, caja.referencia, 'devuelto');
  await cuenta(request, { accion: 'eliminar' });
});

test('recomendar a un amigo da 100 puntos cuando recibe su primera compra', async ({ page, request, playwright }) => {
  await entrar(request, 'recomienda@example.com');
  const { invitacion } = (await (await request.get('api/cuenta/')).json()).cuenta as { invitacion: string };
  expect(invitacion).toMatch(/^[0-9a-f]{10}$/);
  const amigo = await playwright.request.newContext({ baseURL: `${origen}/` });
  const comprar = async (r: APIRequestContext, telefono: string, extra: Record<string, unknown> = {}, correo = '') => {
    const s = await enviar(r, 'api/pedidos/', { robot: 'pase-pedido', claveUnica: randomUUID(), metodo: 'contra-entrega', datos: { ...datos, telefono, correo }, lineas: [{ id: 'bun-sorpresa', cantidad: 1 }], totalVisto: 5500, recomendado: invitacion, ...extra });
    expect(s.status()).toBe(201);
    return (await s.json()).pedido as Record<string, string>;
  };
  const saldo = async () => (await datosDe(request))!.puntos;
  const entregados: string[] = [];
  const entregar = async (ref: string) => { await estado(request, ref, 'preparando', 'enviado', 'entregado'); entregados.push(ref); };

  // Para uno mismo no vale: ni con su cuenta, ni con su correo, ni con un código inventado.
  const propio = await comprar(request, '55550001');
  await entregar(propio.referencia!);
  expect(await saldo()).toBe(25);
  await entregar((await comprar(amigo, '55550002', {}, 'Recomienda@example.com')).referencia!);
  await entregar((await comprar(amigo, '55550003', { recomendado: '0000000000' })).referencia!);
  await entregar((await comprar(amigo, '55550001')).referencia!); // teléfono que ya usó quien recomienda
  expect(await saldo()).toBe(25);

  // El amigo llega por el enlace, que se recuerda y desaparece de la dirección.
  await page.goto(`catalogo/?de=${invitacion}`);
  await expect(page).toHaveURL(/\/catalogo\/$/);
  await page.goto('producto/bun-sorpresa/');
  await page.getByRole('button', { name: /Agregar/ }).first().click();
  await page.goto('checkout/');
  for (const [k, v] of Object.entries({ nombre: datos.nombre, telefono: '55550004', direccion: datos.direccion, referencias: datos.referencias })) await page.locator(`#${k}`).fill(v);
  await page.locator('#departamento').selectOption('Guatemala');
  await page.locator('#municipio').selectOption('Guatemala');
  await page.locator('#zona').selectOption('10');
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page).toHaveURL(/\/pedido\/\?ref=/);
  const u = new URL(page.url()).searchParams;
  const { pedido } = await (await amigo.get(`api/pedidos/${u.get('ref')}/`, { headers: { 'X-Clave': u.get('clave')! } })).json();
  expect(JSON.stringify(pedido)).not.toContain('recomienda');
  // Otro pedido del mismo amigo antes de recibir el primero no cuenta aparte.
  const segundo = await comprar(amigo, '55550004');
  expect(await saldo()).toBe(25); // comprar no basta: debe recibirlo
  await entregar(pedido.referencia);
  await entregar(segundo.referencia!);
  expect(await saldo()).toBe(125);
  const { movimientos } = (await datosDe(request))! as unknown as { movimientos: { motivo: string; referencia: string; cantidad: number }[] };
  expect(movimientos[0]).toMatchObject({ motivo: 'recomendacion', referencia: '', cantidad: 100 });

  await page.context().addCookies((await request.storageState()).cookies);
  await page.goto('cuenta/');
  await expect(page.getByLabel('Tu enlace')).toHaveValue(`${origen}/?de=${invitacion}`);
  await expect(page.getByText('Ganados por recomendar a un amigo')).toBeVisible();
  await sinDesborde(page);

  // Si el amigo devuelve la compra, se descuentan; borrar la cuenta no afecta los pedidos.
  // Simula una compra entregada con otra regla de puntos: se quita lo que se dio, no lo que daría hoy.
  conBase((b) => { b.prepare("UPDATE movimientos SET cantidad = 40 WHERE motivo = 'compra' AND referencia = ?").run(pedido.referencia); });
  await estado(request, pedido.referencia, 'devuelto');
  expect(await saldo()).toBe(25);
  expect((await cuenta(request, { accion: 'eliminar' })).status()).toBe(200);
  // Sin ventas de más para las otras pruebas.
  for (const ref of entregados.filter((x) => x !== pedido.referencia)) await estado(request, ref, 'devuelto');
  await amigo.dispose();
});

test('si el dominio del correo falla, el aviso del pedido llega igual y el panel dice el motivo', async ({ page, request }) => {
  sinDominio = true;
  expect((await cuenta(request, { accion: 'codigo', correo: 'nadie@example.com', robot: 'pase-cuenta' })).status()).toBe(502);
  const s = await pedir(request, 'bun-sorpresa', 1, 5500);
  expect(s.status()).toBe(201);
  const { referencia } = (await s.json()).pedido;
  await expect.poll(() => correos.map((c) => c.subject)).toEqual([`Pedido nuevo ${referencia}`]);
  await page.setExtraHTTPHeaders({ 'Cf-Access-Jwt-Assertion': (await admin())['Cf-Access-Jwt-Assertion'] });
  const aviso = page.locator('[data-falla-correo]');
  await expect(async () => { await page.goto('admin/avisos/'); await expect(aviso).toContainText('403 The example.com domain is not verified.', { timeout: 500 }); }).toPass();
  // Cuando se corrige, el aviso desaparece y no hay que esperar para pedir otro código.
  sinDominio = false;
  await entrar(request, 'nadie@example.com');
  await page.goto('admin/avisos/');
  await expect(aviso).toHaveCount(0);
  await cuenta(request, { accion: 'eliminar' });
  await estado(request, referencia, 'cancelado');
});

test('el botón de descargar la app abre la instalación o los pasos, solo en teléfonos', async ({ page, browser }) => {
  await page.goto('');
  const boton = page.locator('main').getByRole('button', { name: 'Descargar app' });
  await boton.click();
  const pasos = page.getByRole('dialog', { name: 'Descarga la app de Squishgt' });
  await expect(pasos).toContainText('Agregar a la pantalla principal');
  await expect(pasos).toContainText('Abrir en Chrome');
  await expect(pasos).not.toContainText('Agregar a inicio', { useInnerText: true });
  await pasos.getByRole('button', { name: 'Cerrar' }).click();

  await page.evaluate(() => window.dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => { document.title = 'instalando'; } })));
  await boton.click();
  await expect(page).toHaveTitle('instalando');
  await expect(pasos).toBeHidden();
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  await expect(boton).toBeHidden();

  for (const [opciones, texto] of [[devices['iPhone 13'], 'Agregar a inicio'], [{ ...devices['Pixel 7'], userAgent: `${devices['Pixel 7'].userAgent} Instagram 300.0` }, 'Chrome o Safari'], [devices['Desktop Chrome'], null]] as const) {
    const { defaultBrowserType: _, ...o } = opciones;
    const otro = await browser.newContext({ ...o, baseURL: 'http://localhost:4330/' });
    const p = await otro.newPage();
    await p.goto('');
    const b = p.getByRole('button', { name: 'Descargar app' });
    if (texto) { await b.first().click(); await expect(p.locator('[data-instalar-pasos]')).toContainText(texto, { useInnerText: true }); }
    else await expect(b).toHaveCount(0);
    await otro.close();
  }
});

test('una misma conexión no puede hacer pedidos sin límite', async ({ request }) => {
  const estados: number[] = [];
  for (let i = 0; i < 7; i++) estados.push((await request.post('api/pedidos/', { headers: { Origin: origen, 'CF-Connecting-IP': '198.19.0.9' }, data: { robot: 'pase-pedido', claveUnica: randomUUID(), metodo: 'contra-entrega', datos, lineas: [] } })).status());
  expect(new Set(estados.slice(0, 5)).has(429)).toBe(false);
  expect(estados.slice(5)).toEqual([429, 429]);
});

test('las páginas no se guardan en intermediarios, se adelantan y salen en el mapa del sitio', async ({ request }) => {
  const h = (await request.get('catalogo/')).headers();
  expect(h['cache-control']).toBe('private, no-cache');
  expect(h['speculation-rules']).toBe('"/adelantar.json"');
  const reglas = await request.get('adelantar.json');
  expect(reglas.headers()['content-type']).toContain('application/speculationrules+json');
  const mapa = await (await request.get('sitemap.xml')).text();
  expect(mapa).toContain('/producto/bun-sorpresa/');
  expect(mapa).not.toContain('/admin');
  expect((await request.get('sitemap.xml/')).status()).not.toBe(500);
});

test('las estadísticas de visitas no se cargan donde hay datos de clientes', async ({ request }) => {
  const permite = async (ruta: string) => ((await request.get(ruta)).headers()['content-security-policy'] ?? '').includes('static.cloudflareinsights.com');
  for (const ruta of ['', 'catalogo/', 'producto/bun-sorpresa/']) expect(await permite(ruta), ruta).toBe(true);
  for (const ruta of ['cuenta/', 'baja/', 'pedido/?ref=SQ-AAAAAA&clave=x', 'mis-pedidos/', 'checkout/']) expect(await permite(ruta), ruta).toBe(false);
  expect(await (await request.get('pedido/')).text()).toContain('name="referrer" content="strict-origin"');
});

test('una misma conexión no puede agotar los códigos de todos', async ({ request }) => {
  const pide = async (ip: string, n: number) => (await request.post('api/cuenta/', { headers: { Origin: origen, 'CF-Connecting-IP': ip }, data: { accion: 'codigo', correo: `tope${n}@example.com`, robot: 'pase-cuenta' } })).status();
  for (const n of [1, 2, 3]) expect(await pide('198.18.9.9', n)).toBe(200);
  expect(await pide('198.18.9.9', 4)).toBe(429);
  expect(await pide('198.18.9.10', 4)).toBe(200);
});

test('avisa de productos nuevos por notificación y por correo, una sola vez', async ({ page, request }) => {
  for (const mala of ['https://otra.example/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.otra.example/x', 'https://a@fcm.googleapis.com/x', 5]) expect((await enviar(request, 'api/avisos/', { direccion: mala })).status()).toBe(400);
  for (const d of ['uno', 'dos', 'cerrado', 'quitado']) expect((await enviar(request, 'api/avisos/', { direccion: `http://127.0.0.1:4333/${d}` })).status()).toBe(201);
  await enviar(request, 'api/avisos/', { direccion: 'http://127.0.0.1:4333/quitado', quitar: true });
  await entrar(request, 'si@example.com', true);
  correos.length = 0;

  expect((await request.post('admin/api/avisos/', { headers: { Origin: origen }, data: { titulo: 'Hola', texto: 'Hola' } })).status()).toBe(403);
  await page.setExtraHTTPHeaders({ 'Cf-Access-Jwt-Assertion': (await admin())['Cf-Access-Jwt-Assertion'] });
  page.on('dialog', (d) => void d.accept());
  await page.goto('admin/avisos/');
  await sinDesborde(page);
  await page.getByLabel('Título').fill('Llegaron <b>osos</b>');
  await page.locator('[name="productos"]').first().check();
  falla = true;
  await page.getByRole('button', { name: 'Enviar aviso' }).click();
  await expect(page.locator('[data-error]')).toContainText('no aceptó el envío');
  falla = false;
  await page.reload();
  await page.getByRole('button', { name: 'Continuar el envío' }).click();
  await expect(page.getByText('Aviso enviado.')).toBeVisible();
  expect(empujes.map((e) => e.url).sort()).toEqual(['/cerrado', '/dos', '/uno']);
  expect(empujes[0]!.firma).toMatch(/^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=B[\w-]{86}$/);
  expect(correos.map((c) => c.to[0])).toEqual(['ana@example.com', 'si@example.com']);
  expect(correos[0]!.html).toContain('Llegaron &#60;b&#62;osos');
  expect(correos[0]!.html).toMatch(/\/correo\/[a-z-]+\.jpg/);
  for (const [, imagen] of correos[0]!.html!.matchAll(/<img src="([^"]+)"/g)) expect((await request.get(new URL(imagen!).pathname)).status(), imagen).toBe(200);
  expect(await (await request.get('api/avisos/')).json()).toMatchObject({ titulo: 'Llegaron <b>osos</b>' });

  // El botón de Gmail cancela sin abrir la página; con otra clave no pasa nada y abrir el enlace no cancela.
  const encabezados = correos[1]!.headers!;
  expect(encabezados['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
  const unToque = encabezados['List-Unsubscribe']!.slice(1, -1);
  const gmail = (url: string) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'List-Unsubscribe=One-Click' });
  expect((await gmail(unToque.replace(/clave=.*/, `clave=${'0'.repeat(48)}`))).status).toBe(200);
  expect((await fetch(unToque)).url).toContain('/baja/?clave=');
  expect((await datosDe(request))!.avisos).toBe(true);
  expect((await gmail(unToque)).status).toBe(200);
  expect((await datosDe(request))!.avisos).toBe(false);
  conBase((b) => { b.prepare("UPDATE cuentas SET avisos = 1 WHERE correo = 'si@example.com'").run(); });

  // Dejar de recibirlos con el enlace del correo.
  const enlace = correos[1]!.html!.match(/href="([^"]+\/baja\/\?clave=[0-9a-f]{48})"/)![1]!;
  await page.goto(enlace);
  await page.getByRole('button', { name: 'Dejar de recibirlos' }).click();
  await expect(page.getByText('Ya no te enviaremos correos')).toBeVisible();
  expect((await datosDe(request))!.avisos).toBe(false);
});
