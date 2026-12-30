import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { correoActivo } from '@/servidor/correo';
import { cuentaDe, datosCuenta, eliminarCuenta, entrar, enviarCodigo, guardarCuenta, salir } from '@/servidor/cuentas';
import { esPersona, mensajeRobot } from '@/servidor/robot';
import { falla, json, leerJson, visitante } from '@/servidor/respuestas';

export const GET: APIRoute = async ({ cookies }) => {
  const id = await cuentaDe(cookies);
  return json({ cuenta: id && (await datosCuenta(id)) });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const { success } = await env.LIMITE.limit({ key: `cuenta:${visitante(request)}` });
  if (!success) return falla('Hiciste demasiados intentos. Espera un minuto y prueba de nuevo.', 429);
  const d = await leerJson(request, 5000);
  if (!d) return falla('Solicitud no válida.');
  if (d.accion === 'salir') { await salir(cookies); return json({ listo: true }); }

  if (d.accion === 'codigo' || d.accion === 'entrar') {
    if (!correoActivo()) return falla('Las cuentas todavía no están disponibles.', 503);
    if (d.accion === 'entrar') {
      const r = await entrar(d, cookies);
      return r.ok ? json({ nueva: r.nueva }) : falla(r.mensaje, r.estado);
    }
    if (!(await esPersona(d.robot, 'cuenta', request))) return falla(mensajeRobot, 403);
    const r = await enviarCodigo(d.correo, visitante(request));
    return r.ok ? json({ enviado: true }) : falla(r.mensaje, r.estado);
  }

  const id = await cuentaDe(cookies);
  if (!id) return falla('Tu sesión terminó. Vuelve a entrar.', 401);
  if (d.accion === 'guardar') {
    const r = await guardarCuenta(id, d);
    return r.ok ? json({ listo: true }) : falla(r.mensaje, r.estado);
  }
  if (d.accion === 'eliminar') { await eliminarCuenta(id, cookies); return json({ listo: true }); }
  return falla('Solicitud no válida.');
};
