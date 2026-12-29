// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// En GitHub Pages el sitio vive en una subcarpeta (/squishiesgt).
// El flujo de publicación define BASE_PATH; en un dominio propio queda en "/".
export default defineConfig({
  site: process.env.SITE_URL || 'https://derekmorsantt.github.io',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  security: { csp: true },
  vite: {
    plugins: [/** @type {any} */ (tailwindcss())],
    build: { assetsInlineLimit: 0 },
  },
});
