import { expect, test as base, type Page } from '@playwright/test';

/** Falla si el navegador reporta errores, incluidos bloqueos de seguridad (CSP). */
const test = base.extend<{ sinErrores: void }>({
  sinErrores: [async ({ page }, usar) => {
    const errores: string[] = [];
    page.on('pageerror', (e) => errores.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400) errores.push(`${r.status()} ${r.url()}`); });
    await usar();
    expect(errores).toEqual([]);
  }, { auto: true }],
});

async function agregar(page: Page, slug: string, color?: string) {
  await page.goto(`producto/${slug}/`);
  if (color) await page.getByText(color, { exact: true }).click();
  await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
}

async function llenar(page: Page, depto: string, muni: string) {
  await page.getByLabel('Nombre completo').fill('Ana López');
  await page.getByLabel('Teléfono').fill('+502 5555 1234');
  await page.getByLabel('Departamento').selectOption(depto);
  await page.getByLabel('Municipio').selectOption(muni);
  await page.getByLabel('Dirección completa').fill('5a avenida 10-20');
  await page.getByLabel('Referencias para encontrarla').fill('Portón negro');
}

test('capital: mensajero, pago al recibir y un solo pedido con doble clic', async ({ page }) => {
  await agregar(page, 'nube-mimosa', 'Rosa');
  await page.getByRole('button', { name: /Agregar una unidad/ }).click();
  await expect(page.locator('[data-lineas]').first()).toContainText('Q170');
  await page.getByRole('link', { name: 'Finalizar compra' }).click();
  await llenar(page, 'Guatemala', 'Guatemala');
  await expect(page.locator('[data-entrega-nombre]')).toHaveText('Mensajero a domicilio');

  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await expect(page.getByText('Seleccione su zona.')).toBeVisible();
  await expect(page.locator('#zona')).toBeFocused();
  await page.locator('#zona').selectOption('10');
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await expect(page.getByText('5a avenida 10-20, zona 10, Guatemala, Guatemala')).toBeVisible();

  await page.getByRole('button', { name: 'Confirmar pedido' }).dblclick();
  await expect(page.getByRole('heading', { name: 'Gracias, Ana' })).toBeVisible();
  await expect(page.locator('[aria-current="step"]')).toHaveText('Pedido recibido');
  await expect(page.getByRole('heading', { name: 'Pago al recibir' })).toBeVisible();
  const total = await page.evaluate(() => JSON.parse(localStorage.getItem('squishiesgt:pedidos-prueba') ?? '[]').length);
  expect(total).toBe(1);
  await expect(page.locator('[data-unidades]')).toBeHidden();
});

test('departamento: Forza, transferencia y comprobante en revisión', async ({ page }) => {
  await agregar(page, 'rana-saltarina');
  await page.getByRole('link', { name: 'Finalizar compra' }).click();
  await llenar(page, 'Petén', 'Flores');
  await expect(page.locator('[data-entrega-nombre]')).toHaveText('Forza Delivery');
  await expect(page.locator('#zona')).toBeHidden();
  await page.getByText('Transferencia bancaria').click();
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.getByRole('heading', { name: 'Realice su transferencia' })).toBeVisible();

  const archivo = page.getByLabel('Adjunte su comprobante');
  await archivo.setInputFiles({ name: 'falso.png', mimeType: 'image/png', buffer: Buffer.from('<script>') });
  await expect(page.locator('#estado-comprobante')).toContainText('no es una imagen');
  await archivo.setInputFiles({ name: 'boleta.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7 prueba') });
  await expect(page.locator('#estado-comprobante')).toContainText('sigue pendiente');
  await page.reload();
  await expect(page.locator('#estado-comprobante')).toContainText('boleta.pdf');
  await expect(page.locator('[aria-current="step"]')).toHaveText('Pago pendiente');
});

test('el carrito se conserva y corrige cantidades alteradas', async ({ page }) => {
  await page.goto('');
  await page.evaluate(() => localStorage.setItem('squishiesgt:carrito', JSON.stringify([
    { id: 'aguacate-feliz-bosque', cantidad: 15, precio: 1 }, { id: 'inventado', cantidad: 1 }, null,
  ])));
  await page.reload();
  await page.getByRole('button', { name: 'Abrir carrito' }).click();
  await expect(page.locator('[data-subtotal]')).toHaveText('Q165');
  await expect(page.locator('[data-avisos]')).toContainText('solo quedan 3');
  await page.getByRole('button', { name: 'Eliminar Aguacate Feliz' }).click();
  await expect(page.getByText('Su carrito está vacío')).toBeVisible();
});

test('catálogo: busca sin tildes, filtra y ordena', async ({ page }) => {
  await page.goto('catalogo/');
  await expect(page.locator('[data-conteo]')).toHaveText('12 productos');
  await page.getByLabel('Buscar', { exact: true }).fill('panaderia');
  await page.getByLabel('Buscar', { exact: true }).fill('MAGICO');
  await expect(page.locator('[data-conteo]')).toHaveText('1 producto');
  await page.getByLabel('Buscar', { exact: true }).fill('');
  await page.getByRole('button', { name: 'Fantasía' }).click();
  await page.getByLabel('Solo disponibles').check();
  await page.getByLabel('Ordenar por').selectOption('mayor');
  await expect(page.locator('[data-producto]:visible h3')).toHaveText(['Nube Mimosa', 'Hongo Mágico', 'Estrella Brillo']);
  await page.reload();
  await expect(page.locator('[data-conteo]')).toHaveText('3 productos');
});

test('un producto agotado no se puede comprar', async ({ page }) => {
  await page.goto('producto/fantasma-bu/');
  await expect(page.getByRole('button', { name: 'Agotado' })).toBeDisabled();
});

for (const ruta of ['', 'catalogo/', 'categoria/comida/', 'producto/gato-mochi/', 'envios-y-pagos/', 'checkout/', 'pedido/?ref=nada']) {
  test(`cabe en pantalla: /${ruta}`, async ({ page }) => {
    await page.goto(ruta);
    await expect(page.locator('h1:visible, [data-vacio]:visible').first()).toBeVisible();
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sobra).toBeLessThanOrEqual(0);
  });
}

test('el campo con error queda visible debajo del encabezado', async ({ page }) => {
  await agregar(page, 'rana-saltarina');
  await page.getByRole('link', { name: 'Finalizar compra' }).click();
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await expect(page.locator('#nombre')).toBeFocused();
  await expect.poll(() => page.evaluate(() =>
    document.querySelector('#nombre')!.getBoundingClientRect().top - document.querySelector('header')!.getBoundingClientRect().bottom,
  )).toBeGreaterThan(0);
});
