import type { DatosCuenta } from '@/shared/cuenta';
import { cantidadPuntos } from '@/shared/puntos';
import { enviarCuenta, miCuenta, pintarCuenta } from './cuenta';
import { $, h } from './dom';

const raiz = $('[data-cuenta]');
const perfil = $<HTMLFormElement>('[data-perfil]', raiz);
const nombre = $<HTMLInputElement>('[name="nombre"]', perfil);
const avisos = $<HTMLInputElement>('[name="avisos"]', perfil);
const guardado = $('[data-guardado]', perfil);
const error = $('[data-error-perfil]', perfil);
const titulos = { compra: 'Ganados con el pedido', canje: 'Usados en el pedido', devolucion: 'Ajuste por el pedido' } as const;
const fecha = (t: string) => new Date(`${t.replace(' ', 'T')}Z`).toLocaleDateString('es-GT', { dateStyle: 'long', timeZone: 'America/Guatemala' });
let cuenta: DatosCuenta | null = null;

function pintar(c: DatosCuenta | null): void {
  cuenta = c;
  pintarCuenta(raiz, c);
  if (!c) return;
  $('[data-mi-correo]', raiz).textContent = c.correo;
  nombre.value = c.nombre;
  avisos.checked = c.avisos;
  $<HTMLInputElement>(`[name="foto"][value="${c.foto}"]`, perfil).checked = true;
  $('[data-sin-movimientos]', raiz).hidden = c.movimientos.length > 0;
  $('[data-movimientos]', raiz).replaceChildren(...c.movimientos.map((m) => h('li', { class: 'flex items-baseline justify-between gap-4 py-3' },
    h('span', {}, `${titulos[m.motivo]} ${m.referencia}`, h('span', { class: 'block text-sm text-tinta' }, fecha(m.creado))),
    h('strong', { class: 'whitespace-nowrap font-semibold' }, `${m.cantidad > 0 ? '+' : '−'}${cantidadPuntos(Math.abs(m.cantidad))}`))));
}

perfil.addEventListener('submit', async (e) => {
  e.preventDefault();
  guardado.textContent = '';
  const d = { nombre: nombre.value.trim(), foto: String(new FormData(perfil).get('foto')) as DatosCuenta['foto'], avisos: avisos.checked };
  const r = await enviarCuenta({ accion: 'guardar', ...d });
  error.textContent = r.ok ? '' : r.mensaje;
  error.hidden = r.ok;
  if (r.ok && cuenta) { pintar({ ...cuenta, ...d }); guardado.textContent = 'Guardado.'; }
});
perfil.addEventListener('input', () => { guardado.textContent = ''; });

const terminar = async (accion: 'salir' | 'eliminar') => {
  const r = await enviarCuenta({ accion });
  if (r.ok) location.assign('/');
  else { error.textContent = r.mensaje; error.hidden = false; error.scrollIntoView({ block: 'center' }); }
};
$('[data-salir]', raiz).addEventListener('click', () => void terminar('salir'));
$('[data-eliminar]', raiz).addEventListener('click', () => {
  if (confirm(`¿Eliminar tu cuenta? ${cuenta?.puntos ? `Perderás ${cantidadPuntos(cuenta.puntos)}. ` : ''}No se puede deshacer.`)) void terminar('eliminar');
});

void miCuenta().then(pintar).catch(() => { $('[data-fallo]', raiz).hidden = false; });
