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
  await agregar(page, 'oso-gummy-bear', 'Celeste');
  await page.getByRole('button', { name: /Agregar una unidad/ }).click();
  await expect(page.locator('[data-lineas]').first()).toContainText('Oso Gummy Bear, Celeste');
  await page.getByRole('link', { name: 'Finalizar compra' }).click();
  await llenar(page, 'Guatemala', 'Guatemala');
  await expect(page.locator('[data-entrega-nombre]')).toHaveText('Servicio a domicilio');
  await expect(page.locator('aside [data-envio]')).toHaveText('Q30');
  await expect(page.locator('aside [data-total]')).toHaveText('Q80');

  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await expect(page.getByText('Selecciona tu zona.')).toBeVisible();
  await expect(page.locator('#zona')).toBeFocused();
  await page.locator('#zona').selectOption('10');
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await expect(page.getByText('5a avenida 10-20, zona 10, Guatemala, Guatemala')).toBeVisible();

  await page.getByRole('button', { name: 'Confirmar pedido' }).dblclick();
  await expect(page.getByRole('heading', { name: 'Gracias, Ana' })).toBeVisible();
  await expect(page.locator('[aria-current="step"]')).toHaveText('Pedido recibido');
  await expect(page.getByRole('heading', { name: 'Efectivo al recibir' })).toBeVisible();
  const enlace = new URL(await page.getByRole('link', { name: 'Enviar por WhatsApp' }).getAttribute('href') ?? '');
  expect(enlace.origin + enlace.pathname).toBe('https://wa.me/50254599422');
  const mensaje = enlace.searchParams.get('text');
  expect(mensaje).toContain('2 × Oso Gummy Bear, Celeste');
  expect(mensaje).toContain('Total: Q80');
  expect(mensaje).toContain('zona 10');
  const total = await page.evaluate(() => JSON.parse(localStorage.getItem('squishiesgt:pedidos-prueba') ?? '[]').length);
  expect(total).toBe(1);
  await expect(page.locator('[data-unidades]')).toBeHidden();
});

test('otro municipio de Guatemala: mensajero por Q30, sin zona ni NIT', async ({ page }) => {
  await agregar(page, 'vaca-pinch-toy');
  await page.getByRole('link', { name: 'Finalizar compra' }).click();
  await expect(page.getByLabel(/NIT/)).toHaveCount(0);
  await page.getByLabel('Departamento').selectOption('Guatemala');
  await expect(page.locator('[data-entrega-nombre]')).toHaveText('Servicio a domicilio');
  await llenar(page, 'Guatemala', 'Mixco');
  await expect(page.locator('aside [data-envio]')).toHaveText('Q30');
  await expect(page.locator('#zona')).toBeHidden();
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await expect(page.getByText('5a avenida 10-20, Mixco, Guatemala')).toBeVisible();
  await expect(page.locator('[data-resumen-datos]')).not.toContainText('Factura');
});

test('departamento: Forza, transferencia y comprobante por WhatsApp', async ({ page }) => {
  await agregar(page, 'vaca-pinch-toy');
  await page.getByRole('link', { name: 'Finalizar compra' }).click();
  await llenar(page, 'Petén', 'Flores');
  await expect(page.locator('[data-entrega-nombre]')).toHaveText('Forza Delivery');
  await expect(page.locator('aside [data-envio]')).toHaveText('Por confirmar');
  await expect(page.locator('#zona')).toBeHidden();
  await expect(page.locator('[data-nota-transferencia]')).toBeHidden();
  await page.getByText('Transferencia antes del envío').click();
  await expect(page.locator('[data-nota-transferencia]')).toContainText('comprobante de pago');
  await expect(page.locator('[data-nota-entrega]')).toBeHidden(); // solo se explica lo elegido
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  const aviso = page.locator('[data-aviso-transferencia]');
  await expect(aviso).toContainText('enviarnos el comprobante de pago');
  await expect(aviso).toContainText('Monetaria 7176943137');
  await expect(page.locator('[data-aviso-efectivo]')).toBeHidden();
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.getByRole('heading', { name: 'Transferencia antes del envío' })).toBeVisible();
  await expect(page.locator('[data-monto-transferir]')).toHaveText('Q75');
  await expect(page.getByText('Al recibir tu pedido, transfiere')).toBeHidden();
  await expect(page.getByText('El comprobante es obligatorio.')).toBeVisible();
  await expect(page.locator('[data-enviar]')).toBeHidden();
  await expect(page.getByRole('heading', { name: '¿Cómo pago el envío?' })).toBeVisible();
  expect(new URL(await page.getByRole('link', { name: 'Solicitar total con envío' }).getAttribute('href') ?? '').searchParams.get('text')).toContain('deseo conocer el total con envío de mi pedido SQ-');
  await expect(page.locator('[data-transferencia]')).toContainText('Monetaria 7176943137');
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  const enlace = new URL(await page.getByRole('link', { name: 'Enviar comprobante' }).getAttribute('href') ?? '');
  expect(enlace.origin + enlace.pathname).toBe('https://wa.me/50254599422');
  expect(enlace.searchParams.get('text')).toMatch(/^Hola, adjunto el comprobante de pago de mi pedido SQ-\w+\.\n\n• 1 × Vaca Pinch Toy/);
  await expect(page.locator('[aria-current="step"]')).toHaveText('Pedido recibido');
  await expect(page.locator('[data-pasos] li')).toHaveText(['Pedido recibido', 'Pago confirmado', 'Preparando pedido', 'Enviado', 'En tránsito', 'Entregado']);
});

test('el carrito se conserva y corrige cantidades alteradas', async ({ page }) => {
  await page.goto('');
  await page.evaluate(() => localStorage.setItem('squishiesgt:carrito', JSON.stringify([
    { id: 'vaca-pinch-toy', cantidad: 99, precio: 1 }, { id: 'inventado', cantidad: 1 }, null,
  ])));
  await page.reload();
  await page.getByRole('button', { name: 'Abrir carrito' }).click();
  await expect(page.locator('[data-lineas]').first()).toContainText('Q150');
  await expect(page.locator('[data-avisos]')).toContainText('ya no está disponible');
  await expect(page.locator('[data-subtotal]')).toHaveText('Q150');
  await page.getByRole('button', { name: 'Eliminar Vaca Pinch Toy' }).click();
  await expect(page.getByText('Tu carrito está vacío')).toBeVisible();
});

test('catálogo: busca sin tildes, filtra y conserva los filtros', async ({ page }) => {
  await page.goto('catalogo/');
  await expect(page.locator('[data-conteo]')).toHaveText('41 productos');
  await page.getByLabel('Buscar', { exact: true }).fill('ÓSO amarillo');
  await expect(page.locator('[data-producto]:visible h3')).toHaveText(['Oso Gummy Bear']);
  await page.getByLabel('Buscar', { exact: true }).fill('');
  await page.getByRole('button', { name: 'Objetos' }).click();
  await page.getByLabel('Solo disponibles').check();
  await expect(page.locator('[data-producto]:visible h3')).toHaveText(['Colcha Squishy', 'Almohada Crunchy', 'Corazón Squishy', 'Caja Sorpresa']);
  await page.reload();
  await expect(page.locator('[data-conteo]')).toHaveText('4 productos');
});

test('cada color lleva su propia cuenta de unidades', async ({ page }) => {
  await page.goto('producto/oso-gummy-bear/');
  await page.getByLabel('Cantidad').fill('4'); // de Rosa hay 2
  await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click();
  await expect(page.locator('[data-subtotal]')).toHaveText('Q50');
  await page.getByRole('button', { name: 'Cerrar carrito' }).click();
  await page.getByText('Celeste', { exact: true }).click();
  await page.getByLabel('Cantidad').fill('2');
  await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click();
  await expect(page.locator('[data-subtotal]')).toHaveText('Q95'); // 4 unidades: 5 % menos
  await page.getByRole('button', { name: 'Cerrar carrito' }).click();
  await page.getByText('Amarillo', { exact: true }).click();
  await expect(page.locator('[data-existencia]')).toContainText('Queda 1');
});

test('filtra por tipo y ordena por precio', async ({ page }) => {
  await page.goto('catalogo/');
  await page.getByLabel('Ordenar por').selectOption('mayor');
  await expect(page.locator('[data-producto]:visible h3').first()).toHaveText('Vaca Pinch Toy');
  for (const t of ['Crunch', 'NeeDoh', 'Espuma', 'Cera', 'Vaselina', 'Taba Squishy', 'Jumbos']) await expect(page.getByRole('button', { name: t, exact: true })).toBeVisible();
  await page.getByLabel('Ordenar por').selectOption('menor');
  await expect(page.locator('[data-producto]:visible h3').first()).toHaveText('Oso Gummy Bear');
  await expect(page.locator('[data-producto]:visible').last()).toContainText('Vaca Pinch Toy');
  await page.getByLabel('Ordenar por').selectOption('mayor');
  await page.getByRole('button', { name: 'Taba Squishy', exact: true }).click();
  await expect(page.locator('[data-producto]:visible h3')).toHaveText(['Rebanada de Sandía Squishy']);
  await page.getByRole('button', { name: 'NeeDoh', exact: true }).click();
  await expect(page.locator('[data-producto]:visible h3').first()).toHaveText('Oso Gummy Bear');
  await expect(page.locator('[data-producto]:visible h3', { hasText: 'Vaca' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Espuma', exact: true }).click();
  await expect(page.locator('[data-producto]:visible h3').first()).toHaveText('Vaca Pinch Toy');
  await expect(page.locator('[data-producto]:visible h3', { hasText: 'Oso' })).toHaveCount(0);
  const jumbos = page.getByRole('button', { name: 'Jumbos' });
  await jumbos.click();
  await expect(jumbos).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/tipo=jumbos/);
  await expect(page.locator('[data-producto]:visible')).toHaveCount(await page.locator('[data-tipos~="jumbos"]').count());
  await jumbos.click();
  await expect(page.locator('[data-conteo]')).toHaveText('41 productos');
});

test('los productos nuevos se pueden comprar y no se muestra la edad', async ({ page }) => {
  await agregar(page, 'colcha-squishy', 'Durazno');
  await expect(page.locator('[data-lineas]').first()).toContainText('Colcha Squishy, Durazno');
  await expect(page.locator('[data-subtotal]')).toHaveText('Q25');
  for (const ruta of ['', 'catalogo/', 'producto/colcha-squishy/']) {
    await page.goto(ruta);
    await expect(page.locator('main')).not.toContainText(/edad|Precio por confirmar/i);
  }
});

test('menú con Inicio y botón Regresar', async ({ page }) => {
  await page.goto('catalogo/?tipo=needoh');
  await page.getByRole('link', { name: 'Oso Gummy Bear', exact: true }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Oso Gummy Bear');
  await page.getByRole('link', { name: 'Regresar' }).click();
  await expect(page).toHaveURL(/catalogo\/\?tipo=needoh/);
  // Quien llega directo a un producto regresa al catálogo.
  await page.goto('producto/vaca-pinch-toy/');
  await page.getByRole('link', { name: 'Regresar' }).click();
  await expect(page).toHaveURL(/catalogo\/$/);
  await page.locator('header').getByRole('link', { name: 'Inicio', exact: true }).locator('visible=true').click();
  await expect(page).toHaveTitle('Squishies en Guatemala | Squishgt');
  // Datos para Google: deben poder leerse como JSON.
  const negocio = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(negocio['@graph'].map((x: { '@type': string }) => x['@type'])).toEqual(['OnlineStore', 'WebSite']);
  await expect(page.getByRole('link', { name: 'Regresar' })).toHaveCount(0);
});

test('compartir está arriba en cualquier teléfono, sin desbordar', async ({ page }) => {
  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto('');
    const boton = page.locator('header').getByRole('button', { name: 'Compartir la tienda' });
    await expect(boton).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Abrir carrito' })).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), String(width)).toBe(true);
  }
  await page.locator('header').getByRole('button', { name: 'Compartir la tienda' }).click();
  await expect(page.getByRole('dialog', { name: 'Comparte Squishgt' })).toBeVisible();
});

test('solo se puede copiar lo que el cliente necesita', async ({ page }) => {
  const seleccion = async () => { await page.keyboard.press('ControlOrMeta+a'); return page.evaluate(() => getSelection()?.toString().trim() ?? ''); };
  for (const ruta of ['', 'catalogo/', 'producto/oso-gummy-bear/', 'preguntas/', 'guia/', 'envios-y-pagos/']) {
    await page.goto(ruta);
    await page.getByRole('heading', { level: 1 }).click({ clickCount: 3 });
    expect(await page.evaluate(() => getSelection()?.toString().trim()), ruta).toBe('');
    expect(await seleccion(), ruta).not.toMatch(/squish/i);
  }
  // Lo que se escribe en los campos sí se puede seleccionar.
  await page.goto('catalogo/');
  const buscar = page.getByLabel('Buscar', { exact: true });
  await buscar.fill('oso');
  await buscar.dblclick();
  expect(await buscar.evaluate((i: HTMLInputElement) => i.value.slice(i.selectionStart ?? 0, i.selectionEnd ?? 0))).toBe('oso');

  await agregar(page, 'cerezas-squishy');
  await page.getByRole('link', { name: 'Finalizar compra' }).click();
  await llenar(page, 'Guatemala', 'Guatemala');
  await page.locator('#zona').selectOption('10');
  await page.getByText('Transferencia al recibir').click();
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.getByRole('heading', { name: 'Gracias, Ana' })).toBeVisible();
  // Un toque en la cuenta selecciona solo el número.
  await page.getByText('7176943137').click();
  expect(await page.evaluate(() => getSelection()?.toString().trim())).toBe('7176943137');
  const codigo = page.locator('strong[data-referencia]').first();
  await codigo.click();
  expect(await page.evaluate(() => getSelection()?.toString().trim())).toBe(await codigo.textContent());
  const todo = await seleccion();
  for (const util of ['Banco Industrial', 'Gonzalez Guerra Emily Dayana', '5a avenida 10-20']) expect(todo).toContain(util);
  expect(todo).not.toContain('Seguir comprando');
});

test('compartir: copia el enlace y descarga el código QR', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('');
  await page.locator('footer').getByRole('button', { name: 'Compartir la tienda' }).click();
  const recuadro = page.getByRole('dialog', { name: 'Comparte Squishgt' });
  await recuadro.getByRole('button', { name: 'Copiar enlace' }).click();
  await expect(recuadro.getByRole('status')).toHaveText('Enlace copiado.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('https://squishgt.com');
  await expect.poll(() => recuadro.getByRole('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1332);
  const [archivo] = await Promise.all([page.waitForEvent('download'), recuadro.getByRole('link', { name: 'Descargar QR' }).click()]);
  expect(archivo.suggestedFilename()).toBe('qr-squishgt.png');
  // Si el navegador no deja copiar, el enlace queda seleccionado.
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error()); });
  await recuadro.getByRole('button', { name: 'Copiar enlace' }).click();
  await expect(recuadro.getByRole('status')).toContainText('cópialo desde ahí');
  await page.keyboard.press('Escape');
  await expect(recuadro).toBeHidden();
});

test('botón de mensaje: abre el recuadro y usa el texto modificado', async ({ page }) => {
  await page.goto('producto/cerezas-squishy/');
  await page.getByRole('link', { name: 'Escribir por WhatsApp' }).click();
  const texto = page.getByLabel('Tu mensaje');
  await expect(texto).toHaveValue(/Cerezas Squishy/);
  await texto.fill('Hola & gracias');
  await expect(page.getByRole('link', { name: 'Abrir WhatsApp' })).toHaveAttribute('href', 'https://wa.me/50254599422?text=Hola%20%26%20gracias');
  await page.keyboard.press('Escape');
  await expect(texto).toBeHidden();
});

for (const ruta of ['', 'catalogo/', 'categoria/comida/', 'producto/oso-gummy-bear/', 'envios-y-pagos/', 'preguntas/', 'checkout/', 'pedido/?ref=nada', 'mis-pedidos/', 'guia/', 'test/']) {
  test(`cabe en pantalla: /${ruta}`, async ({ page }) => {
    await page.goto(ruta);
    await expect(page.locator('h1:visible, [data-vacio]:visible').first()).toBeVisible();
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sobra).toBeLessThanOrEqual(0);
  });
}

test('el campo con error queda visible debajo del encabezado', async ({ page }) => {
  await agregar(page, 'vaca-pinch-toy');
  await page.getByRole('link', { name: 'Finalizar compra' }).click();
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await expect(page.locator('#nombre')).toBeFocused();
  await expect.poll(() => page.evaluate(() =>
    document.querySelector('#nombre')!.getBoundingClientRect().top - document.querySelector('header')!.getBoundingClientRect().bottom,
  )).toBeGreaterThan(0);
});

test('el personaje no se recorta al tocarlo', async ({ page }) => {
  for (const ruta of ['catalogo/', 'envios-y-pagos/']) { // la de la portada se estira: tiene su propia prueba
    await page.goto(ruta);
    const imagen = page.locator('main img[src$="personaje-asomado.webp"], body > div img[src$="personaje-asomado.webp"]').first();
    await imagen.scrollIntoViewIfNeeded();
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter((x) => (x as CSSAnimation).animationName === 'asoma' && x.playState === 'running').length)).toBe(0);
    await imagen.hover({ force: true }); // respira siempre: nunca está del todo quieta
    await page.mouse.down();
    await page.waitForTimeout(250);
    const recorte = await imagen.evaluate((img) => {
      const r = img.getBoundingClientRect();
      let peor = Math.max(-r.left, r.right - document.documentElement.clientWidth);
      for (let p = img.parentElement; p && p !== document.body; p = p.parentElement) {
        if (getComputedStyle(p).overflowX === 'visible') continue;
        const c = p.getBoundingClientRect();
        peor = Math.max(peor, c.left - r.left, r.right - c.right);
      }
      return { peor, ancho: r.width / (img as HTMLElement).offsetWidth };
    });
    await page.mouse.up();
    expect(recorte.ancho).toBeGreaterThan(1.1);
    expect(recorte.peor).toBeLessThanOrEqual(0);
  }
});

test('la nube parpadea en la portada y en las demás páginas', async ({ page }) => {
  for (const ruta of ['', 'catalogo/']) {
    await page.goto(ruta);
    const zoe = page.locator('.squish:visible', { has: page.locator('.parpado') }).first();
    const en = (momento: number) => zoe.evaluate((el, m) => {
      for (const a of el.getAnimations({ subtree: true })) if (['parpadeo', 'bajan', 'pestanas'].includes((a as CSSAnimation).animationName)) { a.pause(); a.currentTime = 1600 + 4800 * m; }
      const y = (s: string) => new DOMMatrix(getComputedStyle(el.querySelector(s)!).transform).f;
      return { parpado: y('.parpado .baja'), pestana: y('.baja-izq'), visible: getComputedStyle(el.querySelector('.pestanas')!).visibility };
    }, momento);
    expect(await en(0.2)).toEqual({ parpado: -140, pestana: 0, visible: 'hidden' });
    expect(await en(0.025)).toEqual({ parpado: 0, pestana: 60, visible: 'visible' }); // las pestañas bajan con el párpado
  }
});

test('la portada muestra los más vendidos y los nuevos; las clasificaciones están en el catálogo', async ({ page }) => {
  await page.goto('');
  await expect(page.getByRole('heading', { level: 2 }).filter({ visible: true })).toHaveText(['¿Aún no sabes qué squishy elegir?', 'Los más vendidos', 'Nuevos', 'Cada squishy se siente distinto', 'Caja sorpresa', 'Entrega y pago']);
  const vendidos = page.locator('section', { has: page.getByRole('heading', { name: 'Los más vendidos' }) });
  await expect(vendidos.getByRole('article')).toHaveCount(4);
  // Solo lo recién llegado aparece como nuevo.
  await expect(page.locator('main [data-producto] h3')).toHaveText(['Cocodrilo Squishy', 'Dinosaurio Squishy', 'Queso de Vaselina Squishy', 'Kit para Hacer Slime', 'Kit para Armar Pasteles', 'Conejito Squishy', 'Bao Squishy', 'Barra de Frutas Squishy']);
  await expect(page.locator('header nav:visible a')).toHaveText(['Inicio', 'Catálogo', 'Envíos y pagos', 'Mis pedidos']);
  await expect(page.locator('footer')).toContainText('© 2027 Squishgt');
  await vendidos.getByRole('button', { name: 'Agregar Vaca Pinch Toy al carrito' }).click();
  await expect(page.locator('[data-unidades]')).toHaveText('1');
  await page.goto('catalogo/');
  const clases = page.getByRole('group', { name: 'Clasificación' });
  await expect(clases.getByRole('button')).toHaveText(['Todos', 'Animales', 'Comida', 'Objetos', 'Otros']);
  await clases.getByRole('button', { name: 'Objetos' }).click();
  await expect(page.locator('[data-producto]:visible h3')).toHaveText(['Colcha Squishy', 'Almohada Crunchy', 'Corazón Squishy', 'Caja Sorpresa']);
  await clases.getByRole('button', { name: 'Otros' }).click();
  await expect(page.locator('[data-producto]:visible h3')).toHaveText(['Kit para Hacer Slime', 'Kit para Armar Pasteles', 'Set de Crema y Labios Kathy Kelly']);
});

test('con conexión lenta no se pierde el primer toque en Agregar', async ({ page }) => {
  await page.route('**/_astro/*.js', async (r) => { await new Promise((x) => setTimeout(x, 700)); await r.continue(); });
  await page.goto('producto/vaca-pinch-toy/', { waitUntil: 'commit' });
  await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click(); // espera a que el botón responda
  await expect(page.locator('[data-unidades]')).toHaveText('1');
});

test('con mensajero, la transferencia se hace al recibir', async ({ page }) => {
  await agregar(page, 'vaca-pinch-toy');
  await page.getByRole('link', { name: 'Finalizar compra' }).click();
  await llenar(page, 'Guatemala', 'Mixco');
  await page.getByText('Transferencia al recibir').click();
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.getByText('Al recibir tu pedido, transfiere')).toBeVisible();
  await expect(page.locator('[data-enviar]')).toBeVisible();
  await expect(page.getByRole('heading', { name: '¿Cómo pago el envío?' })).toBeHidden();
});

test('en el teléfono, el botón para completar el pedido siempre está a la vista', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  for (const p of ['fresa-squishy', 'mango-squishy', 'kit-pasteles', 'pikachu-squishy']) {
    await page.goto(`producto/${p}/`);
    await page.locator('[data-agregar][data-abre]').click();
    await expect(page.getByRole('dialog')).toBeVisible();
  }
  await page.goto('checkout/');
  const revisar = page.getByRole('button', { name: 'Revisar mi pedido' });
  await expect(revisar).toBeInViewport({ ratio: 1 });
  await page.locator('aside [data-total]').scrollIntoViewIfNeeded();
  await expect(revisar).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => window.scrollTo(0, document.querySelector('[data-checkout]')!.getBoundingClientRect().bottom + scrollY - innerHeight));
  await expect(revisar).toBeInViewport({ ratio: 1 });
  const [boton, resumen] = [await revisar.boundingBox(), await page.getByRole('complementary', { name: 'Tu pedido' }).boundingBox()];
  expect(boton!.y).toBeGreaterThanOrEqual(resumen!.y + resumen!.height);
});

test('cada producto lleva a WhatsApp para pedir más información', async ({ page }) => {
  await page.goto('producto/set-kathy-kelly/');
  const boton = page.getByRole('link', { name: 'Más información por WhatsApp' });
  await page.getByText('Hello Kitty', { exact: true }).click();
  await expect(boton).toHaveAttribute('href', /^https:\/\/wa\.me\/50254599422\?text=Hola.*Kathy%20Kelly%2C%20Hello%20Kitty.*set-kathy-kelly/);
  await page.goto('producto/kit-pasteles/');
  await expect(boton).toHaveAttribute('href', /Kit%20para%20Armar%20Pasteles/);
});

test('deja una opinión por WhatsApp sin crear cuenta', async ({ page, context }) => {
  await context.route('https://wa.me/**', (ruta) => ruta.fulfill({ body: 'ok' }));
  await page.goto('producto/vaca-pinch-toy/');
  const enviar = page.getByRole('button', { name: 'Enviar por WhatsApp' });
  await enviar.click();
  await expect(page.locator('[data-error-opinion]')).toHaveText('Selecciona de una a cinco estrellas.');
  await page.locator('label[for="estrella-4"]').click();
  await page.getByLabel('Tu nombre').fill('Ana');
  await page.getByLabel('Tu comentario').fill('Muy suave.');
  const [chat] = await Promise.all([context.waitForEvent('page'), enviar.click()]);
  await chat.waitForURL(/wa\.me/);
  expect(new URL(chat.url()).searchParams.get('text')).toBe('Hola, esta es mi opinión sobre Vaca Pinch Toy.\n\n4 de 5 estrellas\nMuy suave.\n\nAna');
});

test('las preguntas frecuentes se abren desde el pie de página', async ({ page }) => {
  await page.goto('');
  await page.getByRole('navigation', { name: 'Pie de página' }).getByRole('link', { name: 'Preguntas frecuentes' }).click();
  await page.getByText('¿Cómo puedo pagar?').click();
  await expect(page.getByText('Con Forza, por transferencia antes del envío')).toBeVisible();
});

test('la nube de la portada se estira al agarrarla y vuelve a su forma', async ({ page }) => {
  await page.goto('');
  const nube = page.locator('[data-nube]');
  await expect(nube).toHaveClass(/elastica/);
  await nube.evaluate((e) => e.scrollIntoView({ block: 'center' })); // respira siempre: no hay que esperar a que quede quieta
  await page.waitForTimeout(2200); // ya se asomó y apareció la burbuja
  const r = (await nube.boundingBox())!;
  const [x, y] = [r.x + r.width * 0.45, r.y + r.height * 0.3];
  // Un punto vacío, justo arriba de la nube.
  const arriba = () => page.screenshot({ clip: { x: r.x + r.width * 0.4, y: r.y - r.width * 0.12, width: 6, height: 6 } });
  const vacio = await arriba();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - r.width * 0.5, { steps: 6 });
  await expect(nube).toHaveClass(/estirando/);
  await expect.poll(async () => (await arriba()).equals(vacio)).toBe(false);
  await page.mouse.up();
  await expect(nube).not.toHaveClass(/estirando/);
  expect((await arriba()).equals(vacio)).toBe(true);
  await expect(nube.locator('[data-zoe]')).toHaveCSS('opacity', '1');
});

test('Zoe saluda al entrar y su nombre queda visible', async ({ page }) => {
  await page.goto('');
  const zoe = page.locator('[data-nube]');
  await expect(zoe).toHaveClass(/saludando/);
  await expect(page.locator('.zoe-brazo')).toBeVisible();
  await expect(page.getByText('Hola, soy Zoe')).toBeVisible();
  await expect(zoe).not.toHaveClass(/saludando/);
  await expect(page.locator('.zoe-brazo')).toBeHidden();
  await expect(page.locator('[data-nube] [data-zoe]')).toHaveCSS('opacity', '1');
});

test('sin movimiento: Zoe no saluda si el dispositivo pide menos animación', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');
  await expect(page.locator('[data-nube]')).toHaveClass(/elastica/);
  await page.waitForTimeout(500);
  await expect(page.locator('[data-nube]')).not.toHaveClass(/saludando/);
  await expect(page.getByText('Hola, soy Zoe')).toBeVisible();
});

test('la flecha invita a estirar a Zoe y se quita al hacerlo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('');
  const pista = page.locator('[data-pista]');
  await expect(pista).toBeVisible();
  await expect(pista).toContainText('Apriétame');
  const r = (await page.locator('[data-nube]').boundingBox())!;
  await page.mouse.move(r.x + r.width / 2, r.y + r.height * 0.4);
  await page.mouse.down();
  await expect(pista).toHaveCSS('opacity', '0');
  await page.mouse.up();
});

test('el carrito sugiere productos y el envío nunca es gratis', async ({ page }) => {
  await page.goto('producto/barra-de-chocolate-squishy/');
  await page.locator('[data-cantidad]').fill('9');
  await page.locator('[data-cantidad]').blur();
  await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click();
  const cajon = page.getByRole('dialog');
  // Lo sugerido se agrega de uno en uno, sin usar la cantidad de la página.
  await cajon.locator('[data-sugerencias] button').first().click();
  await expect(cajon.locator('[data-lineas] > li')).toHaveCount(2);
  await expect(cajon.locator('[data-lineas] > li').nth(1).locator('.min-w-6')).toHaveText('1');
  await cajon.getByRole('link', { name: 'Finalizar compra' }).click();
  await page.getByLabel('Departamento').selectOption('Guatemala');
  await expect(page.locator('aside [data-envio]')).toHaveText('Q30');
  for (const r of ['', 'envios-y-pagos/', 'preguntas/', 'producto/fresa-squishy/']) {
    await page.goto(r);
    expect(await page.locator('body').textContent()).not.toMatch(/gratis/i);
  }
});

test('la tienda trata de tú', async ({ page }) => {
  for (const r of ['', 'catalogo/', 'producto/fresa-squishy/', 'producto/caja-sorpresa/', 'checkout/', 'pedido/?ref=nada', 'mis-pedidos/', 'envios-y-pagos/', 'preguntas/', 'guia/', 'test/', 'favoritos/']) {
    await page.goto(r);
    expect(await page.locator('body').textContent(), r).not.toMatch(/\b(usted|elija|seleccione|escriba|revise|envíenos|escríbanos|avíseme|responda|apriete|desea pagar|su compra|le recomendamos|su carrito|su pedido)\b/i);
  }
});

test('el tiempo de Forza cambia según el día', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-07T18:00:00Z')); // jueves
  await page.goto('');
  await expect(page.locator('[data-tiempo-forza]')).toHaveText('Entrega estimada: lunes o martes.');
  await page.clock.setFixedTime(new Date('2027-01-05T18:00:00Z')); // martes
  await page.goto('envios-y-pagos/');
  await expect(page.locator('[data-tiempo-forza]')).toHaveText('Tiempo estimado de entrega: 2 días.');
});

test('el cliente elige el horario en que puede recibir', async ({ page }) => {
  await agregar(page, 'vaca-pinch-toy');
  await page.getByRole('link', { name: 'Finalizar compra' }).click();
  await llenar(page, 'Guatemala', 'Mixco');
  await expect(page.getByLabel('Desde las')).toBeHidden();
  await page.getByText('Elegir un horario').click();
  await page.getByLabel('Hasta las').selectOption('10');
  await page.getByLabel('Desde las').selectOption('13'); // la hora final se corrige sola
  await expect(page.getByLabel('Hasta las')).toHaveValue('17');
  await page.reload();
  await expect(page.getByLabel('Desde las')).toHaveValue('13');
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await expect(page.locator('[data-resumen-datos]')).toContainText('De 1:00 p. m. a 5:00 p. m.');
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.locator('[data-con-horario]')).toHaveText('Horario para recibir: de 1:00 p. m. a 5:00 p. m.');
  const texto = new URL(await page.getByRole('link', { name: 'Enviar por WhatsApp' }).getAttribute('href') ?? '').searchParams.get('text');
  expect(texto).toContain('Horario para recibir: De 1:00 p. m. a 5:00 p. m.');
});

test('Mis pedidos guarda los anteriores', async ({ page }) => {
  await page.goto('mis-pedidos/');
  // El menú completo se ve sin deslizarlo, también en teléfonos angostos.
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const r = (await page.locator('header nav:visible a').last().boundingBox())!;
    expect(r.x + r.width).toBeLessThanOrEqual(width);
  }
  await expect(page.getByText('Todavía no tienes pedidos.')).toBeVisible();
  await agregar(page, 'vaca-pinch-toy');
  await page.getByRole('link', { name: 'Finalizar compra' }).click();
  await llenar(page, 'Guatemala', 'Mixco');
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.locator('[data-referencia]').first()).toHaveText(/^SQ-/);
  const codigo = await page.locator('[data-referencia]').first().textContent();
  await page.locator('main').getByRole('link', { name: 'Mis pedidos' }).click();
  await expect(page.getByRole('heading', { name: codigo! })).toBeVisible();
  await expect(page.locator('[data-lista]')).toContainText('1 producto. Total: Q105');
  await page.getByRole('link', { name: `Ver el pedido ${codigo}` }).click();
  await expect(page.getByRole('heading', { name: 'Gracias, Ana' })).toBeVisible();
});

test('un pedido para otra persona lleva sus datos y admite efectivo', async ({ page }) => {
  await agregar(page, 'vaca-pinch-toy');
  await page.getByRole('link', { name: 'Finalizar compra' }).click();
  await llenar(page, 'Guatemala', 'Mixco');
  await page.getByLabel('Lo recibe otra persona').check();
  await expect(page.locator('input[value="contra-entrega"]')).toBeEnabled();
  await expect(page.locator('[data-nota-entrega]')).toContainText('Quien recibe paga');
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await expect(page.locator('#error-recibe')).toBeVisible();
  await page.getByLabel('Nombre de quien recibe').fill('Luis Pérez');
  await page.getByLabel('Número de quien recibe').fill('4444 1234');
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await expect(page.getByText('Luis Pérez, 4444 1234')).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.getByRole('heading', { name: 'Gracias, Ana' })).toBeVisible();
  const texto = new URL(await page.getByRole('link', { name: 'Enviar por WhatsApp' }).getAttribute('href') ?? '').searchParams.get('text');
  expect(texto).toContain('Recibe: Luis Pérez');
  expect(texto).toContain('Pago: Efectivo al recibir');
  expect(texto).not.toContain('sin mostrar el precio');
});

test('los favoritos se guardan y el filtro de precio funciona', async ({ page }) => {
  await page.goto('catalogo/');
  await page.getByRole('button', { name: 'Hasta Q25' }).click();
  await expect(page).toHaveURL(/hasta=25/);
  await expect(page.locator('[data-slug="vaca-pinch-toy"]')).toBeHidden();
  await page.getByRole('button', { name: 'Hasta Q75' }).click();
  await expect(page.locator('[data-slug="vaca-pinch-toy"]')).toBeVisible();
  const corazon = page.getByRole('button', { name: 'Guardar Vaca Pinch Toy en favoritos' });
  await corazon.click();
  await expect(corazon).toHaveAttribute('aria-pressed', 'true');
  await page.goto('favoritos/');
  await expect(page.locator('[data-producto]:visible')).toHaveCount(1);
  await page.getByRole('button', { name: 'Guardar Vaca Pinch Toy en favoritos' }).click();
  await expect(page.getByText('Todavía no tienes favoritos')).toBeVisible();
});

test('el test recomienda según las respuestas y la guía lleva al catálogo', async ({ page }) => {
  await page.goto('test/');
  const juego = page.locator('.mini:not(.fuera)');
  const total = await juego.count();
  await page.getByRole('button', { name: 'Que suene al apretarlo' }).click();
  await expect(page.getByRole('heading', { name: '¿Qué figura prefieres?' })).toBeFocused();
  // Se puede cambiar una respuesta; los descartados vuelven.
  await page.getByRole('button', { name: 'Anterior' }).click();
  await expect(juego).toHaveCount(total);
  await page.getByRole('button', { name: 'Esponjoso y liviano' }).click();
  expect(await juego.count()).toBeLessThan(total);
  await page.getByRole('button', { name: 'Animales' }).click();
  // La barra sigue al ratón y, al soltarla, queda en el monto más cercano.
  const barra = page.getByLabel('Mueve la barra para elegir');
  await expect(barra).toBeVisible();
  await barra.press('ArrowRight');
  await expect(page.locator('[data-tope]')).toHaveText('Hasta Q75');
  await barra.press('ArrowLeft');
  await barra.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const r = (await barra.boundingBox())!;
  const en = (parte: number) => r.x + 20 + (r.width - 40) * parte;
  await page.mouse.move(en(1 / 3), r.y + r.height / 2);
  await page.mouse.down();
  await page.mouse.move(en(0.6), r.y + r.height / 2, { steps: 5 });
  expect(Number(await barra.inputValue())).toBeCloseTo(1.8, 0.5);
  await page.mouse.up();
  await expect(barra).toHaveValue('2');
  await expect(page.locator('[data-tope]')).toHaveText('Hasta Q75');
  const antes = page.viewportSize()!;
  await page.setViewportSize({ width: 360, height: 800 }); // nada se sale del recuadro en teléfonos angostos
  await expect.poll(() => page.locator('[data-test]').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  await page.setViewportSize(antes);
  await page.getByRole('button', { name: 'Ver mi resultado' }).click();
  await expect(page.locator('[data-titulo-resultado]')).toContainText('contigo');
  await expect(page.locator('[data-producto][data-slug="vaca-pinch-toy"]')).toBeVisible();
  await page.getByRole('button', { name: 'Volver a empezar' }).click();
  await expect(page.getByText('Pregunta 1 de 3')).toBeVisible();
  await expect(juego).toHaveCount(total);
  await page.goto('guia/');
  for (const t of ['crunch', 'needoh', 'espuma', 'cera', 'vaselina', 'taba', 'jumbos']) await expect(page.locator(`#${t} li`)).toHaveCount(3);
  await page.getByRole('link', { name: 'Ver squishies de tipo NeeDoh' }).click();
  await expect(page.locator('[data-tipo="needoh"]')).toHaveAttribute('aria-pressed', 'true');
});

test('la caja sorpresa cambia de precio al mover la barra', async ({ page, hasTouch }) => {
  await page.goto('');
  await page.getByRole('link', { name: 'Quiero mi caja' }).click();
  const barra = page.getByRole('slider');
  const precio = page.locator('p[data-precio]');
  await expect(precio).toHaveText('Q50');
  await barra.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const r = (await barra.boundingBox())!;
  const y = r.y + r.height / 2;
  const [desde, hasta] = [r.x + 20, r.x + r.width - 15];
  if (hasTouch) {
    // En el teléfono se arrastra con el dedo.
    const cdp = await page.context().newCDPSession(page);
    const tocar = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] });
    await tocar('touchStart', desde);
    for (let i = 1; i <= 8; i++) await tocar('touchMove', desde + ((hasta - desde) * i) / 8);
    await expect(precio).toHaveText('Q200');
    await tocar('touchEnd');
  } else {
    await page.mouse.move(desde, y);
    await page.mouse.down();
    await page.mouse.move(hasta, y, { steps: 8 });
    await expect(precio).toHaveText('Q200');
    await page.mouse.up();
  }
  await barra.press('ArrowLeft');
  await expect(precio).toHaveText('Q150');
  await expect(barra).toHaveAttribute('aria-valuetext', 'Q150');
  await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click();
  await expect(page.locator('[data-lineas]').first()).toContainText('Caja Sorpresa, Q150');
});

test('5 % desde 4 squishies y 4 % por Forza contra entrega, detallados antes de confirmar', async ({ page }) => {
  await page.goto('producto/barra-de-chocolate-squishy/');
  await page.locator('[data-cantidad]').fill('3');
  await page.locator('[data-cantidad]').blur();
  await page.getByRole('button', { name: 'Agregar al carrito', exact: true }).click();
  const cajon = page.getByRole('dialog');
  await expect(cajon.locator('[data-promocion]')).toContainText('Agrega 1 squishy más');
  await cajon.getByRole('button', { name: /Agregar una unidad/ }).click();
  await expect(cajon.locator('[data-monto-descuento]')).toHaveText('−Q5');
  await expect(cajon.locator('[data-subtotal]')).toHaveText('Q95');
  await cajon.getByRole('link', { name: 'Finalizar compra' }).click();
  await llenar(page, 'Petén', 'Flores');
  await expect(page.locator('[data-entrega-detalle]')).toContainText(/2 días|lunes o martes/);
  await expect(page.locator('[data-nota-entrega]')).toContainText('4 % de tu compra: Q3.80');
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  const cobro = page.locator('[data-paso="revision"] [data-cobro]');
  await expect(cobro).toBeVisible();
  for (const [clave, monto] of [['subtotal', 'Q100'], ['descuento', '−Q5'], ['recargo', 'Q3.80'], ['envio', 'Por confirmar'], ['total', 'Q98.80']]) await expect(cobro.locator(`[data-${clave}]`)).toHaveText(monto!);
  // Al pagar por transferencia no hay recargo.
  await page.getByRole('button', { name: 'Cambiar datos' }).click();
  await page.locator('input[value="transferencia"]').check();
  await expect(page.locator('aside [data-recargo]')).toHaveCount(0);
  await expect(page.locator('aside [data-total]')).toHaveText('Q95');
  await page.locator('input[value="contra-entrega"]').check();
  await page.getByRole('button', { name: 'Revisar mi pedido' }).click();
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.locator('[data-pedido] [data-recargo]')).toHaveText('Q3.80');
  const texto = new URL(await page.getByRole('link', { name: 'Enviar por WhatsApp' }).getAttribute('href') ?? '').searchParams.get('text');
  expect(texto).toContain('Recargo del 4 % por pago contra entrega con Forza: Q3.80');
  expect(texto).toContain('Total sin envío: Q98.80');
});
