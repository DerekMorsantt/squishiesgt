/**
 * Deja listo un servidor LOCAL de pruebas: base de datos vacía con los
 * productos iniciales y una llave falsa que imita a Cloudflare Access.
 * No toca ninguna cuenta ni servicio real.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { exportJWK, exportPKCS8, generateKeyPair } from 'jose';

const marca = '# Generado para pruebas locales';
if (existsSync('.dev.vars') && !readFileSync('.dev.vars', 'utf8').startsWith(marca)) {
  throw new Error('.dev.vars tiene valores propios; muévalo antes de correr las pruebas.');
}
const { publicKey, privateKey } = await generateKeyPair('RS256', { extractable: true });
const jwks = { keys: [{ ...(await exportJWK(publicKey)), kid: 'pruebas', alg: 'RS256', use: 'sig' }] };
mkdirSync('tests/nube/.local', { recursive: true });
writeFileSync('tests/nube/.local/llave.pem', await exportPKCS8(privateKey), { mode: 0o600 });
writeFileSync('.dev.vars', `${marca}
ACCESS_EQUIPO=pruebas
ACCESS_AUD=panel-de-pruebas
ADMIN_CORREOS=admin@example.com
RESEND_CLAVE=clave-falsa
AVISO_CORREO=avisos@example.com
AVISO_URL_PRUEBA=http://127.0.0.1:4331/emails
AVISO_REMITENTE=Squishgt <avisos@example.com>
AVISOS_LLAVE='${JSON.stringify(await exportJWK((await generateKeyPair('ES256', { extractable: true })).privateKey))}'
TURNSTILE_CLAVE=clave-robot-falsa
TURNSTILE_URL_PRUEBA=http://127.0.0.1:4332/siteverify
CERTIFICADOS_PRUEBA='${JSON.stringify(jwks)}'
`);
const correr = (...a) => execFileSync('npx', a, { stdio: 'inherit', env: { ...process.env, DESTINO: 'cloudflare', CLOUDFLARE_ENV: 'pruebas', CI: '1' } });
// Un servidor abierto seguiría usando la base anterior.
try { execFileSync('npx', ['astro', 'preview', 'stop'], { stdio: 'ignore' }); } catch { /* no había ninguno */ }
rmSync('.cloudflare', { recursive: true, force: true });
correr('astro', 'build', '--mode', 'pruebas');
correr('cf', 'd1', 'migrations', 'apply', '00000000-0000-4000-8000-000000000001', '--local', '--mode', 'pruebas');
