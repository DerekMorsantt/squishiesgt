/** Activa las notificaciones de productos nuevos en este dispositivo. */
import { enviarCuenta } from './cuenta';
import { $ } from './dom';

const raiz = document.querySelector<HTMLElement>('[data-telefono]');
if (raiz) {
  const texto = $('[data-telefono-texto]', raiz);
  const boton = $<HTMLButtonElement>('[data-telefono-boton]', raiz);
  const agente = navigator.userAgent;
  const iphone = /iPhone|iPad|iPod/.test(agente) || (agente.includes('Macintosh') && navigator.maxTouchPoints > 1);
  const instalada = window.matchMedia('(display-mode: standalone)').matches;
  const dentroDeApp = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview/i.test(agente);
  const compatible = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

  const pintar = (t: string, b: string | null, activo = false) => {
    texto.textContent = t;
    boton.hidden = b === null;
    boton.textContent = b;
    boton.dataset.activo = activo ? '1' : '';
    boton.disabled = false;
    boton.removeAttribute('data-espera');
  };
  const invitar = () => pintar('Te avisamos de los productos nuevos, sin correo ni cuenta.', 'Activar notificaciones');
  const activado = () => pintar('Listo. Este dispositivo recibirá un aviso cuando haya productos nuevos.', 'Dejar de recibirlas', true);
  const bloqueado = () => pintar('Las notificaciones de esta página están bloqueadas. Actívalas en los ajustes de tu navegador y vuelve a intentarlo.', null);

  const suscripcion = async () => (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription() ?? null;
  const registrar = (s: PushSubscription, quitar = false) => enviarCuenta({ direccion: s.endpoint, quitar }, '/api/avisos/');

  async function activar(): Promise<void> {
    const permiso = await Notification.requestPermission();
    if (permiso === 'denied') { bloqueado(); return; }
    if (permiso !== 'granted') { invitar(); return; }
    await navigator.serviceWorker.register('/sw.js');
    const { pushManager } = await navigator.serviceWorker.ready;
    const s = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raiz!.dataset.llave! });
    const r = await registrar(s);
    if (r.ok) activado();
    else { await s.unsubscribe(); pintar(r.mensaje, 'Intentar de nuevo'); }
  }
  async function quitar(): Promise<void> {
    const s = await suscripcion();
    if (s) { await registrar(s, true); await s.unsubscribe(); }
    invitar();
  }

  boton.addEventListener('click', () => {
    boton.disabled = true;
    (boton.dataset.activo ? quitar() : activar()).catch(() => pintar('No pudimos activar las notificaciones en este navegador. Intenta de nuevo.', 'Intentar de nuevo'));
  });

  if (dentroDeApp) pintar('Para activarlas, abre squishgt.com en Chrome o Safari. Desde aquí tu teléfono no lo permite.', null);
  else if (iphone && !instalada && !compatible) pintar('En iPhone, toca Compartir en Safari, elige «Agregar a inicio» y abre Squishgt desde ese ícono. Ahí podrás activarlas.', null);
  else if (!compatible) pintar('Este navegador no permite recibir notificaciones.', null);
  else if (Notification.permission === 'denied') bloqueado();
  else {
    void suscripcion().then((s) => {
      if (!s) { invitar(); return; }
      activado();
      // Una vez por visita se confirma que la tienda todavía la tiene guardada.
      try { if (sessionStorage.getItem('squishgt:avisos')) return; sessionStorage.setItem('squishgt:avisos', '1'); } catch { /* sin almacenamiento */ }
      void registrar(s);
    }).catch(invitar);
  }
}
