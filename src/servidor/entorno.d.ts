declare module 'cloudflare:workers' {
  import type { D1Database, R2Bucket, RateLimit } from '@cloudflare/workers-types';
  export const env: {
    DB: D1Database;
    FOTOS: R2Bucket;
    COMPROBANTES: R2Bucket;
    LIMITE: RateLimit;
    ACCESS_EQUIPO?: string;
    ACCESS_AUD?: string;
    ADMIN_CORREOS?: string;
    CERTIFICADOS_PRUEBA?: string;
  };
}
declare namespace App {
  interface Locals {
    /** Correo verificado por Cloudflare Access. Solo existe dentro de /admin. */
    admin?: string;
  }
}
