import { defineConfig, devices } from '@playwright/test';

/** Tienda con servidor y panel, contra la base local que crea scripts/preparar-pruebas.mjs. */
const ejecutable = process.env.CHROMIUM_PATH;

export default defineConfig({
  testDir: 'tests/nube',
  timeout: 20_000,
  workers: 1, // comparten base de datos y existencias
  forbidOnly: !!process.env.CI,
  use: {
    ...devices['Pixel 7'],
    baseURL: 'http://localhost:4330/',
    trace: 'retain-on-failure',
    ...(ejecutable ? { launchOptions: { executablePath: ejecutable } } : {}),
  },
  webServer: {
    command: 'npx astro preview --mode pruebas --port 4330',
    env: { DESTINO: 'cloudflare', CLOUDFLARE_ENV: 'pruebas' },
    url: 'http://localhost:4330/', reuseExistingServer: true,
  },
});
