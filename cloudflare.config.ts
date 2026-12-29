import { bindings, defineConfig } from 'cf/config';

/**
 * Servidor de la tienda. Solo se usa con `npm run build:nube`.
 * Los valores secretos nunca se escriben en este archivo: el repositorio es público.
 */
export default defineConfig((ctx) => ({
  worker: {
    name: 'squishiesgt',
    compatibilityDate: '2026-11-01',
    previewUrls: false,
    observability: { enabled: true },
    env: {
      DB: bindings.d1({ name: 'squishiesgt', ...(ctx.mode === 'pruebas' ? { id: '00000000-0000-4000-8000-000000000001' } : {}) }),
      FOTOS: bindings.r2({ name: 'squishiesgt-fotos' }),
      /** Privado: solo se lee desde el panel. */
      COMPROBANTES: bindings.r2({ name: 'squishiesgt-comprobantes' }),
      LIMITE: bindings.rateLimit({ namespace: '1001', simple: { limit: 10, period: 60 } }),
      /** Nombre del equipo de Cloudflare Access y etiqueta AUD de la aplicación /admin. */
      ACCESS_EQUIPO: bindings.secret(),
      ACCESS_AUD: bindings.secret(),
      /** Correos que pueden administrar, separados por comas. */
      ADMIN_CORREOS: bindings.secret(),
      /** Aviso de pedidos: clave de Resend y correo que lo recibe. */
      RESEND_CLAVE: bindings.secret(),
      AVISO_CORREO: bindings.secret(),
      // Llave pública de mentira para las pruebas locales. No existe en producción.
      ...(ctx.mode === 'pruebas' ? { CERTIFICADOS_PRUEBA: bindings.secret(), AVISO_URL_PRUEBA: bindings.secret() } : {}),
    },
  },
}));
