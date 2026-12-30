import { envios, tienda } from '@/data/tienda';
import { departamentos } from '@/data/guatemala';
import { precio, quetzales, textoMonto } from '@/shared/dinero';
import { aceptaContraEntrega, cotizar, desglose, entregaPara, esCapital, nombreEntrega, nombrePago, pagaAntes, validarDatos, type Cotizacion, type Errores } from '@/shared/reglas';
import { horarioValido, textoHorario, TODO_EL_DIA } from '@/shared/horario';
import { tiempoEntrega } from '@/shared/llegada';
import { ruta } from '@/shared/ruta';
import type { Articulo, DatosEntrega, MetodoPago } from '@/shared/tipos';
import { cantidadPuntos, puntosGanados, puntosNecesarios } from '@/shared/puntos';
import { catalogo, guardar, leer } from './carrito';
import { miCuenta } from './cuenta';
import { $, h } from './dom';
import { crear, preparar } from './pedidos';

const raiz = $('[data-checkout]');
const form = $<HTMLFormElement>('[data-formulario]', raiz);
const avisos = $('[data-avisos]', raiz);
const titulo = $('[data-titulo]', raiz);
const pasoDatos = $('[data-paso="datos"]', raiz);
const pasoRevision = $('[data-paso="revision"]', raiz);
const confirmar = $<HTMLButtonElement>('[data-confirmar]', raiz);
const depto = $<HTMLSelectElement>('#departamento');
const muni = $<HTMLSelectElement>('#municipio');
const contraEntrega = $<HTMLInputElement>('input[value="contra-entrega"]', form);
const transferencia = $<HTMLInputElement>('input[value="transferencia"]', form);

const otra = $<HTMLInputElement>('[data-otra]', form);

const BORRADOR = 'squishiesgt:datos';
const claves = ['nombre', 'telefono', 'correo', 'departamento', 'municipio', 'zona', 'direccion', 'referencias', 'recibe', 'telefonoRecibe'] as const satisfies readonly (keyof DatosEntrega)[];
const control = (k: string) => $<HTMLInputElement | HTMLSelectElement>(`#${k}`);

let articulos: Map<string, Articulo>;
let actual: Cotizacion;
let claveUnica = '';

const bloquePuntos = raiz.querySelector<HTMLElement>('[data-puntos]');
const casillaPuntos = bloquePuntos?.querySelector<HTMLInputElement>('[data-con-puntos]');
/** undefined: todavía no se sabe si hay una sesión abierta. */
let misPuntos: number | null | undefined;
const conPuntos = () => !!casillaPuntos?.checked;
/** Los puntos pagan todos los productos o ninguno. */
function pintarPuntos(sin: Cotizacion): void {
  if (!bloquePuntos || !casillaPuntos || misPuntos === undefined) return;
  const cuesta = puntosNecesarios(sin.subtotal - sin.descuento);
  const alcanza = misPuntos !== null && !sin.faltanPrecios && cuesta > 0 && misPuntos >= cuesta;
  const gana = cantidadPuntos(puntosGanados({ ...sin, canje: 0 }));
  if (!alcanza) casillaPuntos.checked = false;
  $('[data-puntos-opcion]', bloquePuntos).hidden = !alcanza;
  $('[data-puntos-entrar]', bloquePuntos).hidden = misPuntos !== null;
  $('[data-puntos-texto]', bloquePuntos).textContent = misPuntos === null ? `Entra a tu cuenta y gana ${gana} con esta compra. También puedes comprar sin cuenta.`
    : alcanza ? `Tienes ${cantidadPuntos(misPuntos)} y los productos de este pedido cuestan ${cantidadPuntos(cuesta)}. ¡Te los puedes llevar gratis! Solo pagas el envío.`
    : `Tienes ${cantidadPuntos(misPuntos)}. Con esta compra ganas ${gana} más cuando la recibas.${cuesta > 0 ? ` Para llevarte gratis estos productos te faltan ${cantidadPuntos(cuesta - misPuntos)}.` : ''}`;
  bloquePuntos.hidden = false;
}

const avisar = (texto: string) => { avisos.textContent = texto; avisos.hidden = !texto; };
const cuando = $('[data-horario]', form);
const desde = $<HTMLSelectElement>('#desde');
const hasta = $<HTMLSelectElement>('#hasta');
const porHoras = $<HTMLInputElement>('input[value="horario"]', cuando);
const horario = () => (porHoras.checked ? `${desde.value}-${hasta.value}` : TODO_EL_DIA);
/** La hora final siempre queda después de la inicial. */
function pintarHorario(): void {
  $('[data-horas]', cuando).hidden = !porHoras.checked;
  for (const o of hasta.options) o.disabled = o.hidden = Number(o.value) <= Number(desde.value);
  if (hasta.selectedOptions[0]?.disabled) hasta.value = hasta.options[hasta.options.length - 1]!.value;
}
const capturar = () => Object.fromEntries(claves.map((k) => [k, otra.checked || !k.toLowerCase().includes('recibe') ? control(k).value : undefined]).concat([['horario', horario()]])) as unknown as DatosEntrega;
const metodo = () => new FormData(form).get('metodo') as MetodoPago;

function municipios(): void {
  const lista = departamentos[depto.value] ?? [];
  muni.replaceChildren(h('option', { value: '' }, lista.length ? 'Selecciona una opción' : 'Primero selecciona el departamento'), ...lista.map((m) => h('option', { value: m }, m)));
}

function marcar(errores: Errores): void {
  for (const k of claves) {
    const p = $(`#error-${k}`);
    p.textContent = errores[k] ?? '';
    p.hidden = !errores[k];
    control(k).setAttribute('aria-invalid', String(!!errores[k]));
  }
}

function pintar(): void {
  const entrega = entregaPara(depto.value, muni.value);
  actual = cotizar(leer(), articulos, entrega, 'contra-entrega');
  if (actual.avisos.length) {
    avisar(actual.avisos.join(' '));
    guardar(actual.lineas);
    return;
  }
  const vacio = actual.lineas.length === 0;
  $('[data-vacio]', raiz).hidden = !vacio;
  $('[data-contenido]', raiz).hidden = vacio;

  $('[data-campo="zona"]', raiz).hidden = !esCapital(depto.value, muni.value);
  $('[data-entrega]', raiz).hidden = !entrega;
  if (entrega) {
    $('[data-entrega-nombre]', raiz).textContent = nombreEntrega[entrega];
    $('[data-entrega-detalle]', raiz).textContent = entrega === 'mensajero' && actual.envio !== null ? `${precio(actual.envio)}. ${tiempoEntrega('mensajero', new Date())}` : `El costo depende del destino y te lo confirmamos por WhatsApp. ${tiempoEntrega('forza', new Date())}`;
    for (const i of raiz.querySelectorAll<HTMLElement>('[data-icono]')) i.hidden = i.dataset.icono !== entrega;
  }
  $('[data-datos-otra]', raiz).hidden = !otra.checked;
  pintarPuntos(actual);
  if (conPuntos()) actual = cotizar(leer(), articulos, entrega, 'contra-entrega', true);
  const permitido = !entrega || aceptaContraEntrega(entrega, actual.total);
  contraEntrega.disabled = !permitido;
  if (!permitido) transferencia.checked = true;
  const conRecargo = actual.recargo;
  actual = cotizar(leer(), articulos, entrega, metodo(), conPuntos());
  $('[data-sin-efectivo]', raiz).hidden = permitido;
  $('[data-nota-entrega]', raiz).textContent = `${otra.checked ? 'Quien recibe paga el total en efectivo.' : 'Pagas el total en efectivo cuando recibes el pedido.'}${conRecargo ? ` Con Forza se agrega el ${envios.recargoContraEntregaForza} % de tu compra: ${quetzales(conRecargo)}.` : ''}`;

  $('[data-titulo-transferencia]', raiz).textContent = nombrePago('transferencia', entrega, otra.checked);
  $('[data-nota-transferencia]', raiz).textContent = pagaAntes(entrega, otra.checked)
    ? `Transfieres a ${tienda.cuenta.banco}, nos envías el comprobante de pago por WhatsApp y preparamos tu pedido al verificar el pago.`
    : `Transfieres a ${tienda.cuenta.banco} cuando recibes el pedido y nos envías el comprobante de pago por WhatsApp.`;
  const transfiere = metodo() === 'transferencia';
  $('[data-nota-entrega]', raiz).hidden = transfiere;
  $('[data-nota-transferencia]', raiz).hidden = !transfiere;
  $('[data-aviso-transferencia]', raiz).hidden = !transfiere;
  $('[data-aviso-antes]', raiz).hidden = !pagaAntes(entrega, otra.checked);
  $('[data-aviso-recibir]', raiz).hidden = pagaAntes(entrega, otra.checked);
  const efectivo = raiz.querySelector<HTMLElement>('[data-aviso-efectivo]');
  if (efectivo) efectivo.hidden = transfiere && pagaAntes(entrega, otra.checked);

  $('[data-resumen]', raiz).replaceChildren(...actual.lineas.map((l) =>
    h('li', { class: 'flex items-center gap-3 py-3' },
      h('img', { src: l.imagen, alt: '', width: 56, height: 56, class: 'size-14 rounded-xl object-cover' }),
      h('span', { class: 'grow leading-tight' }, h('strong', { class: 'block font-semibold' }, [l.nombre, l.variante].filter(Boolean).join(', ')), h('span', { class: 'text-sm text-tinta' }, `${l.cantidad} × ${l.precio === null ? 'precio por confirmar' : quetzales(l.precio)}`)),
      h('span', { class: 'font-semibold' }, l.precio === null ? '' : quetzales(l.precio * l.cantidad)))));
  for (const lista of raiz.querySelectorAll('[data-cobro]')) {
    lista.replaceChildren(...desglose(actual).map((x) => {
      const texto = x.clave === 'envio' && !entrega ? 'Selecciona tu departamento' : actual.faltanPrecios && ['subtotal', 'total'].includes(x.clave) ? precio(null) : textoMonto(x.monto);
      return h('div', { class: `flex justify-between gap-4${x.clave === 'total' ? ' pt-1 font-titulo text-2xl font-semibold' : ''}` },
        h('dt', {}, x.texto), h('dd', { class: x.clave === 'envio' ? 'text-right' : 'whitespace-nowrap', [`data-${x.clave}`]: true }, texto));
    }));
  }
}

function mostrar(paso: 'datos' | 'revision'): void {
  pasoDatos.hidden = paso !== 'datos';
  pasoRevision.hidden = paso !== 'revision';
  $('[data-revisar]', raiz).hidden = paso !== 'datos';
  confirmar.hidden = paso !== 'revision';
  titulo.textContent = paso === 'datos' ? 'Finalizar compra' : 'Revisa tu pedido';
  titulo.focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (pasoDatos.hidden) return;
  avisar('');
  const { datos, errores } = validarDatos(capturar());
  marcar(errores);
  const primero = claves.find((k) => errores[k]);
  if (primero) { control(primero).focus(); return; }
  const entrega = entregaPara(datos.departamento, datos.municipio);
  if (!entrega) return;
  claveUnica = crypto.randomUUID();
  const filas: [string, string][] = [
    [datos.recibe ? 'Compra' : 'Recibe', datos.nombre],
    ['Teléfono', `${datos.telefono.slice(0, 4)} ${datos.telefono.slice(4)}`],
    ...(datos.correo ? [['Correo', datos.correo] as [string, string]] : []),
    ...(datos.recibe ? [['Recibe', `${datos.recibe}, ${datos.telefonoRecibe?.slice(0, 4)} ${datos.telefonoRecibe?.slice(4)}`] as [string, string]] : []),
    ['Dirección', [datos.direccion, datos.zona && `zona ${datos.zona}`, datos.municipio, datos.departamento].filter(Boolean).join(', ')],
    ['Referencias', datos.referencias],
    ['Entrega', `${nombreEntrega[entrega]}. ${tiempoEntrega(entrega, new Date())}${actual.lineas.some((l) => l.preventa) ? ' Los productos en preventa se envían cuando estén disponibles.' : ''}`],
    ['Horario', textoHorario(datos.horario)],
    ['Pago', nombrePago(metodo(), entrega, otra.checked)],
  ];
  $('[data-resumen-datos]', raiz).replaceChildren(...filas.map(([k, v]) =>
    h('div', { class: 'grid gap-x-4 py-3 sm:grid-cols-[9rem_1fr]' }, h('dt', { class: 'text-tinta' }, k), h('dd', { class: 'font-semibold break-words' }, v))));
  mostrar('revision');
  preparar();
});

$('[data-volver]', raiz).addEventListener('click', () => mostrar('datos'));

confirmar.addEventListener('click', () => {
  confirmar.disabled = true;
  void crear({ claveUnica, lineas: leer(), datos: capturar(), metodo: metodo(), totalVisto: actual.total, conPuntos: conPuntos() }, $('[data-robot]', raiz))
    .then((r) => {
      if (r.ok) {
        guardar([]);
        location.assign(ruta(`/pedido/?ref=${encodeURIComponent(r.pedido.referencia)}&clave=${r.pedido.claveUnica}`));
      } else {
        avisar(r.mensaje);
        void catalogo(true).then((c) => { articulos = c; pintar(); }).catch(() => {});
        confirmar.disabled = false;
        mostrar('datos');
      }
    })
    .catch(() => { avisar('No pudimos crear el pedido. Revisa tu conexión e intenta de nuevo.'); confirmar.disabled = false; });
});

// Los datos sobreviven a una recarga, pero se borran al cerrar la pestaña.
form.addEventListener('input', () => { try { sessionStorage.setItem(BORRADOR, JSON.stringify(capturar())); } catch { /* sin almacenamiento */ } });
depto.addEventListener('change', () => { municipios(); pintar(); });
muni.addEventListener('change', pintar);
cuando.addEventListener('input', pintarHorario); // antes de que el formulario guarde el borrador
otra.addEventListener('change', pintar);
casillaPuntos?.addEventListener('change', pintar);
contraEntrega.addEventListener('change', pintar);
transferencia.addEventListener('change', pintar);
window.addEventListener('carrito', () => { if (!confirmar.disabled) { pintar(); if (!pasoRevision.hidden) mostrar('datos'); } });

try {
  const previo = JSON.parse(sessionStorage.getItem(BORRADOR) ?? '{}') as Partial<DatosEntrega>;
  for (const k of claves) {
    if (typeof previo[k] === 'string') control(k).value = previo[k] ?? '';
    if (k === 'departamento') municipios();
  }
  if (previo.horario && previo.horario !== TODO_EL_DIA && horarioValido(previo.horario)) {
    porHoras.checked = true;
    [desde.value, hasta.value] = previo.horario.split('-') as [string, string];
  }
  otra.checked = typeof previo.recibe === 'string';
} catch { municipios(); }

pintarHorario();
catalogo()
  .then((c) => {
    articulos = c;
    pintar();
    if (bloquePuntos) void miCuenta().then((x) => { misPuntos = x?.puntos ?? null; if (pasoRevision.hidden) pintar(); }).catch(() => { /* se compra igual, sin puntos */ });
  })
  .catch(() => avisar('No pudimos cargar tu pedido. Revisa tu conexión y recarga la página.'));
