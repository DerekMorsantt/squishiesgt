// @ts-check
import { mkdir, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import cloudflare from '@astrojs/cloudflare';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import sharp from 'sharp';

/**
 * Dos formas de compilar el mismo sitio:
 * - normal: páginas fijas para GitHub Pages, sin panel ni servidor.
 * - DESTINO=cloudflare: con servidor, base de datos y panel en /admin.
 */
const nube = process.env.DESTINO === 'cloudflare';
process.env.PUBLIC_SERVIDOR = nube ? '1' : '';
const local = (/** @type {string} */ camino) => fileURLToPath(new URL(camino, import.meta.url));

/** @type {import('astro').AstroIntegration} */
const servidor = {
  name: 'squishiesgt:servidor',
  hooks: {
    'astro:config:setup': ({ injectRoute, addMiddleware }) => {
      addMiddleware({ order: 'pre', entrypoint: local('./src/servidor/middleware.ts') });
      const rutas = {
        '/api/pedidos': 'api/pedidos.ts',
        '/api/pedidos/[ref]': 'api/pedido.ts',
        '/api/mis-pedidos': 'api/mis-pedidos.ts',
        '/api/opiniones': 'api/opiniones.ts',
        '/api/cuenta': 'api/cuenta.ts',
        '/api/avisos': 'api/avisos.ts',
        '/api/baja': 'api/baja.ts',
        '/sitemap.xml': 'api/mapa.ts',
        '/cuenta': 'cuenta/index.astro',
        '/baja': 'cuenta/baja.astro',
        '/premios': 'cuenta/premios.astro',
        '/admin/avisos': 'admin/avisos.astro',
        '/admin/api/avisos': 'admin/api/avisos.ts',
        '/fotos/[nombre].jpg': 'api/foto.ts',
        '/videos/[nombre].mp4': 'api/video.ts',
        '/admin/clientes': 'admin/clientes.astro',
        '/admin/ventas': 'admin/ventas.astro',
        '/admin/pedidos.csv': 'admin/api/exportar.ts',
        '/admin/opiniones': 'admin/opiniones.astro',
        '/admin/api/opiniones': 'admin/api/opiniones.ts',
        '/admin/api/videos': 'admin/api/videos.ts',
        '/admin': 'admin/pedidos.astro',
        '/admin/pedidos/[ref]': 'admin/pedido.astro',
        '/admin/productos': 'admin/productos.astro',
        '/admin/productos/nuevo': 'admin/producto.astro',
        '/admin/productos/[slug]': 'admin/producto.astro',
        '/admin/api/fotos': 'admin/api/fotos.ts',
        '/admin/api/productos': 'admin/api/productos.ts',
        '/admin/api/ventas': 'admin/api/ventas.ts',
        '/admin/api/pedidos/[ref]': 'admin/api/pedido.ts',
      };
      for (const [pattern, archivo] of Object.entries(rutas)) {
        injectRoute({ pattern, entrypoint: local(`./src/${archivo}`), prerender: false });
      }
    },
    // Gmail estropea los bordes de las fotos sin fondo: para los correos van en JPG, sobre lila.
    'astro:build:done': async ({ dir }) => {
      const destino = new URL('correo/', dir);
      await mkdir(destino, { recursive: true });
      const fotos = (await readdir(local('./public/productos'))).filter((f) => f.endsWith('-m.webp'));
      await Promise.all(fotos.map((f) => sharp(local(`./public/productos/${f}`)).flatten({ background: '#efe9f3' }).jpeg({ quality: 88, mozjpeg: true })
        .toFile(fileURLToPath(new URL(f.replace('-m.webp', '.jpg'), destino)))));
    },
  },
};

export default defineConfig({
  site: process.env.SITE_URL || (nube ? 'https://squishgt.com' : 'https://derekmorsantt.github.io'),
  // En GitHub Pages el sitio vive en una subcarpeta (/squishiesgt).
  base: nube ? '/' : process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  // El navegador solo carga lo que sale de la propia tienda: nada de otros sitios.
  // La versión con servidor suma a Cloudflare Turnstile, que distingue personas de robots.
  security: { csp: { ...(nube ? { scriptDirective: { resources: ["'self'", 'https://challenges.cloudflare.com'] } } : {}), directives: [
    "default-src 'self'", "img-src 'self' data: blob:", "media-src 'self' blob:", "font-src 'self'", "connect-src 'self'",
    "object-src 'none'", nube ? 'frame-src https://challenges.cloudflare.com' : "frame-src 'none'", "base-uri 'none'", "form-action 'self'", ...(nube ? [/** @type {const} */ ("frame-ancestors 'none'")] : []),
  ] } },
  ...(nube ? { output: 'server', outDir: './dist-nube', session: false, adapter: cloudflare({ imageService: 'passthrough' }), integrations: [servidor] } : {}),
  vite: {
    plugins: [/** @type {any} */ (tailwindcss())],
    resolve: { alias: nube ? { '@fuente': local('./src/servidor/fuente.ts') } : {} },
    build: { assetsInlineLimit: 0 },
  },
});
