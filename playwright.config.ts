import { defineConfig, devices } from '@playwright/test';

// Prueba el sitio ya compilado, en la misma carpeta donde se publica.
const base = (process.env.BASE_PATH ?? '').replace(/\/$/, '');
const ejecutable = process.env.CHROMIUM_PATH;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: `http://localhost:4321${base}/`,
    trace: 'retain-on-failure',
    ...(ejecutable ? { launchOptions: { executablePath: ejecutable } } : {}),
  },
  projects: [
    { name: 'celular', use: { ...devices['Pixel 7'] } },
    { name: 'computadora', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: { command: 'npm run preview', url: `http://localhost:4321${base}/`, reuseExistingServer: !process.env.CI },
});
