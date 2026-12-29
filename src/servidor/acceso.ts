import { createLocalJWKSet, createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';

export interface Ajustes {
  ACCESS_EQUIPO?: string;
  ACCESS_AUD?: string;
  ADMIN_CORREOS?: string;
  CERTIFICADOS_PRUEBA?: string;
}

let llaves: { emisor: string; obtener: JWTVerifyGetKey } | undefined;

/**
 * Devuelve el correo del administrador, o null. Exige que Cloudflare Access
 * haya firmado la identidad para ESTA aplicación y que el correo esté
 * autorizado. Si falta algún ajuste, nadie entra.
 */
export async function verificarAdmin(firma: string | null, a: Ajustes): Promise<string | null> {
  const permitidos = (a.ADMIN_CORREOS ?? '').toLowerCase().split(',').map((c) => c.trim()).filter(Boolean);
  if (!firma || !a.ACCESS_EQUIPO || !a.ACCESS_AUD || !permitidos.length) return null;
  const emisor = `https://${a.ACCESS_EQUIPO}.cloudflareaccess.com`;
  if (llaves?.emisor !== emisor) {
    llaves = {
      emisor,
      obtener: a.CERTIFICADOS_PRUEBA
        ? createLocalJWKSet(JSON.parse(a.CERTIFICADOS_PRUEBA))
        : createRemoteJWKSet(new URL(`${emisor}/cdn-cgi/access/certs`)),
    };
  }
  try {
    const { payload } = await jwtVerify(firma, llaves.obtener, {
      issuer: emisor, audience: a.ACCESS_AUD, algorithms: ['RS256'], requiredClaims: ['exp', 'email'],
    });
    const correo = String(payload.email).toLowerCase();
    return permitidos.includes(correo) ? correo : null;
  } catch {
    return null;
  }
}
