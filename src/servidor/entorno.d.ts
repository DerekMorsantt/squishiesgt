declare module 'cloudflare:workers' {
  import type { D1Database, R2Bucket, RateLimit } from '@cloudflare/workers-types';
  export const env: {
    DB: D1Database;
    FOTOS: R2Bucket;
    LIMITE: RateLimit;
    LECTURAS: RateLimit;
    ACCESS_EQUIPO?: string;
    ACCESS_AUD?: string;
    ADMIN_CORREOS?: string;
    CERTIFICADOS_PRUEBA?: string;
    RESEND_CLAVE?: string;
    AVISO_CORREO?: string;
    AVISO_REMITENTE?: string;
    AVISOS_LLAVE?: string;
    AVISO_URL_PRUEBA?: string;
    TURNSTILE_CLAVE?: string;
    TURNSTILE_URL_PRUEBA?: string;
  };
  export function waitUntil(promesa: Promise<unknown>): void;
}
declare namespace App {
  interface Locals {
    /** Correo verificado por Cloudflare Access. Solo existe dentro de /admin. */
    admin?: string;
  }
}
