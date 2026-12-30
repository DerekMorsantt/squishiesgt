import type { DatosCuenta } from '@/shared/cuenta';
import { cantidadPuntos } from '@/shared/puntos';
import { enviarCuenta, miCuenta, pintarCuenta } from './cuenta';
import { $, h } from './dom';
import { misPedidos } from './pedidos';
import { tarjeta } from './tarjeta-pedido';

const raiz = $('[data-cuenta]');
const perfil = $<HTMLFormElement>('[data-perfil]', raiz);
const nombre = $<HTMLInputElement>('[name="nombre"]', perfil);
const avisos = $<HTMLInputElement>('[name="avisos"]', perfil);
const guardado = $('[data-guardado]', raiz);
const dialogo = $<HTMLDialogElement>('[data-dialogo-perfil]', raiz);
const error = $('[data-error-perfil]', perfil);
const titulos = { compra: 'Ganados con el pedido', canje: 'Usados en el pedido', devolucion: 'Ajuste por el pedido', recomendacion: 'Ganados por recomendar a un amigo', 'recomendacion-devuelta': 'Ajuste: tu amigo devolvió su compra' } as const;
const fecha = (t: string) => new Date(`${t.replace(' ', 'T')}Z`).toLocaleDateString('es-GT', { dateStyle: 'long', timeZone: 'America/Guatemala' });
const enlace = $<HTMLInputElement>('[data-mi-enlace]', raiz);
const enlaceListo = $('[data-enlace-listo]', raiz);
let cuenta: DatosCuenta | null = null;

function pintar(c: DatosCuenta | null): void {
  cuenta = c;
  pintarCuenta(raiz, c);
  if (!c) return;
  $('[data-mi-correo]', raiz).textContent = c.correo;
  enlace.value = `${location.origin}/?de=${c.invitacion}`;
  const meta = raiz.querySelector<HTMLElement>('[data-meta]');
  if (meta) {
    const falta = Number(meta.dataset.meta) - c.puntos;
    $<HTMLProgressElement>('progress', meta).value = c.puntos;
    $('[data-falta]', meta).textContent = falta > 0 ? `Te faltan ${cantidadPuntos(falta)} para un squishy gratis` : '¡Ya puedes llevarte un squishy gratis!';
  }
  $('[data-sin-movimientos]', raiz).hidden = c.movimientos.length > 0;
  $('[data-movimientos]', raiz).replaceChildren(...c.movimientos.map((m) => h('li', { class: 'flex items-baseline justify-between gap-4 py-3' },
    h('span', {}, `${titulos[m.motivo]} ${m.referencia}`.trim(), h('span', { class: 'block text-sm text-lila-200' }, fecha(m.creado))),
    h('strong', { class: 'whitespace-nowrap font-semibold' }, `${m.cantidad > 0 ? '+' : '−'}${cantidadPuntos(Math.abs(m.cantidad))}`))));
}

/** Cuántos se muestran aquí; el resto está en «Mis pedidos». */
const recientes = 3;
async function pintarPedidos(): Promise<void> {
  try {
    const lista = await misPedidos();
    $('[data-pedidos]', raiz).replaceChildren(...lista.slice(0, recientes).map((p) => tarjeta(p, 'h3')));
    $('[data-sin-pedidos]', raiz).hidden = lista.length > 0;
    $('[data-todos]', raiz).hidden = lista.length <= recientes;
  } catch { $('[data-fallo-pedidos]', raiz).hidden = false; }
  $('[data-cargando]', raiz).hidden = true;
}

$('[data-editar]', raiz).addEventListener('click', () => {
  if (!cuenta) return;
  nombre.value = cuenta.nombre;
  avisos.checked = cuenta.avisos;
  $<HTMLInputElement>(`[name="foto"][value="${cuenta.foto}"]`, perfil).checked = true;
  guardado.textContent = '';
  error.hidden = true;
  dialogo.showModal();
});
$('[data-cerrar-perfil]', raiz).addEventListener('click', () => dialogo.close());
dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });

perfil.addEventListener('submit', async (e) => {
  e.preventDefault();
  const d = { nombre: nombre.value.trim(), foto: String(new FormData(perfil).get('foto')) as DatosCuenta['foto'], avisos: avisos.checked };
  const r = await enviarCuenta({ accion: 'guardar', ...d });
  error.textContent = r.ok ? '' : r.mensaje;
  error.hidden = r.ok;
  if (r.ok && cuenta) { pintar({ ...cuenta, ...d }); dialogo.close(); guardado.textContent = 'Perfil guardado.'; }
});

const compartir = $<HTMLButtonElement>('[data-compartir-enlace]', raiz);
compartir.hidden = typeof navigator.share !== 'function';
compartir.addEventListener('click', () => {
  void navigator.share({ title: 'Squishgt', text: 'Te recomiendo Squishgt, squishies en Guatemala.', url: enlace.value }).catch(() => { /* cerró el menú */ });
});
$('[data-copiar-mi-enlace]', raiz).addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(enlace.value); enlaceListo.textContent = 'Enlace copiado.'; }
  catch { enlace.select(); enlaceListo.textContent = 'Quedó seleccionado: cópialo desde ahí.'; }
});

const terminar = async (accion: 'salir' | 'eliminar') => {
  const r = await enviarCuenta({ accion });
  if (r.ok) location.assign('/');
  else { error.textContent = r.mensaje; error.hidden = false; error.scrollIntoView({ block: 'center' }); }
};
$('[data-salir]', raiz).addEventListener('click', () => void terminar('salir'));
$('[data-eliminar]', raiz).addEventListener('click', () => {
  if (confirm(`¿Eliminar tu cuenta? ${cuenta?.puntos ? `Perderás ${cantidadPuntos(cuenta.puntos)}. ` : ''}No se puede deshacer.`)) void terminar('eliminar');
});

void miCuenta().then((c) => { pintar(c); if (c) void pintarPedidos(); }).catch(() => { $('[data-fallo]', raiz).hidden = false; });
