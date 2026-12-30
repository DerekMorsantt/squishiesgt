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
      DB: bindings.d1({ name: 'squishiesgt', id: ctx.mode === 'pruebas' ? '00000000-0000-4000-8000-000000000001' : '235f8b09-523d-494f-94c0-a45f13047877' }),
      FOTOS: bindings.r2({ name: 'squishiesgt-fotos' }),
      LIMITE: bindings.rateLimit({ namespace: '1001', simple: { limit: 10, period: 60 } }),
      /** Consultas de pedidos y cuentas. Es amplio porque muchos teléfonos comparten la misma dirección. */
      LECTURAS: bindings.rateLimit({ namespace: '1002', simple: { limit: 120, period: 60 } }),
      /** Nombre del equipo de Cloudflare Access y etiqueta AUD de la aplicación /admin. */
      ACCESS_EQUIPO: bindings.secret(),
      ACCESS_AUD: bindings.secret(),
      /** Correos que pueden administrar, separados por comas. */
      ADMIN_CORREOS: bindings.secret(),
      /** Aviso de pedidos: clave de Resend y correo que lo recibe. */
      RESEND_CLAVE: bindings.secret(),
      AVISO_CORREO: bindings.secret(),
      /** «Squishgt <avisos@dominio>» cuando el dominio está verificado en Resend. Enciende las cuentas. */
      AVISO_REMITENTE: bindings.secret(),
      /** Llave privada (JWK, ES256) que firma las notificaciones del navegador. */
      AVISOS_LLAVE: bindings.secret(),
      /** Clave privada de Turnstile, contra pedidos y opiniones de robots. */
      TURNSTILE_CLAVE: bindings.secret(),
      // Llave pública de mentira para las pruebas locales. No existe en producción.
      ...(ctx.mode === 'pruebas' ? { CERTIFICADOS_PRUEBA: bindings.secret(), AVISO_URL_PRUEBA: bindings.secret(), TURNSTILE_URL_PRUEBA: bindings.secret() } : {}),
    },
  },
}));
