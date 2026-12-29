import { aCentavos, enviar, mostrarError } from './admin-comun';
import { $, h, listo } from './dom';
import { abrirFoto, reducir } from './foto';
import { prepararVideo } from './video';

interface Variante { id: string; nombre: string; precio: number | null; precioAntes?: number; existencias: number; fotos: string[] }
interface Editada { id: string; antes: number; fotos: string[]; caja: HTMLElement; nombre: HTMLInputElement; precio: HTMLInputElement; oferta: HTMLInputElement; unidades: HTMLInputElement }

const form = $<HTMLFormElement>('[data-producto]');
const inicial = JSON.parse(form.dataset.producto ?? '{}') as { slug: string; portada: string; video: string; totales: number | null; variantes: Variante[] };
const guardar = $<HTMLButtonElement>('[data-guardar]');
const lista = $('[data-variantes]');
const compartidas = $<HTMLInputElement>('[data-compartidas]');
const totales = $<HTMLInputElement>('input[name="totales"]');
const mini = (f: string) => `/${f.replace(/\.(webp|jpg)$/, '-m.$1')}`;
let portada = inicial.portada;
let video = inicial.video;
let editadas: Editada[] = [];
let subiendo = 0;

async function subir(archivo: File): Promise<string | null> {
  subiendo++;
  guardar.disabled = true;
  guardar.textContent = 'Subiendo foto…';
  try {
    const imagen = await abrirFoto(archivo);
    if (!imagen) { mostrarError('No pudimos leer esa foto. Use una imagen JPG o PNG.'); return null; }
    const datos = new FormData();
    datos.set('grande', await reducir(imagen, 1200), 'grande.jpg');
    datos.set('mini', await reducir(imagen, 480), 'mini.jpg');
    return (await enviar<{ foto: string }>('POST', '/admin/api/fotos/', datos))?.foto ?? null;
  } finally {
    if (--subiendo === 0) { guardar.disabled = false; guardar.textContent = 'Guardar producto'; }
  }
}

function pintarPortada(): void {
  const img = $<HTMLImageElement>('[data-portada]');
  img.hidden = !portada;
  if (portada) img.src = mini(portada);
}
const entradaPortada = $<HTMLInputElement>('[data-subir-portada]');
entradaPortada.addEventListener('change', async () => {
  const archivo = entradaPortada.files?.[0];
  entradaPortada.value = '';
  const foto = archivo && await subir(archivo);
  if (foto) { portada = foto; pintarPortada(); }
});

const entradaVideo = $<HTMLInputElement>('[data-subir-video]');
function pintarVideo(): void {
  const v = $<HTMLVideoElement>('[data-video]');
  v.hidden = $('[data-quitar-video]').hidden = !video;
  if (video) v.src = `/${video}`; else v.removeAttribute('src');
}
entradaVideo.addEventListener('change', async () => {
  const archivo = entradaVideo.files?.[0];
  entradaVideo.value = '';
  if (!archivo) return;
  subiendo++;
  guardar.disabled = true;
  guardar.textContent = 'Subiendo video…';
  try {
    const r = await prepararVideo(archivo);
    if ('mensaje' in r) { mostrarError(r.mensaje); return; }
    const datos = new FormData();
    datos.set('video', r.video, 'video.mp4');
    const subido = await enviar<{ video: string }>('POST', '/admin/api/videos/', datos);
    if (subido) { video = subido.video; pintarVideo(); }
  } finally {
    if (--subiendo === 0) { guardar.disabled = false; guardar.textContent = 'Guardar producto'; }
  }
});
$('[data-quitar-video]').addEventListener('click', () => { video = ''; pintarVideo(); });

const opciones = [...form.querySelectorAll<HTMLInputElement>('input[name="opciones"]')];
const clase = () => opciones.find((o) => o.checked)?.value ?? 'uno';
const elegirClase = (valor: string) => { for (const o of opciones) o.checked = o.value === valor; };
let ultimaClase = clase();

function ajustar(): void {
  const varias = clase() !== 'uno';
  const palabra = clase() === 'estilo' ? 'estilo' : 'color';
  $('[data-ayuda-opciones]').hidden = $('[data-agregar-color]').hidden = !varias;
  $('[data-agregar-color]').textContent = `Agregar otro ${palabra}`;
  // El total compartido solo queda para lo que ya lo usa, como la caja sorpresa.
  $('[data-compartir]').hidden = !varias || inicial.totales === null;
  if (!varias) compartidas.checked = false;
  $('[data-total]').hidden = !compartidas.checked;
  for (const e of editadas) {
    e.caja.querySelector<HTMLElement>('[data-solo-varias]')!.hidden = !varias;
    const quitar = e.caja.querySelector<HTMLElement>('[data-quitar]')!;
    quitar.hidden = !varias || editadas.length < 2;
    quitar.textContent = `Quitar ${palabra}`;
    e.caja.querySelector<HTMLElement>('[data-solo-varias] span')!.textContent = `Nombre del ${palabra}`;
    e.caja.querySelector<HTMLElement>('[data-texto-foto]')!.textContent = varias ? `Agregar fotos de este ${palabra}` : 'Agregar más fotos';
    e.unidades.closest('label')!.hidden = compartidas.checked;
  }
}

function agregar(v: Variante): void {
  const campo = (etiqueta: string, valor: string, extra: Record<string, string> = {}) => {
    const entrada = h('input', { class: 'campo', value: valor, ...extra });
    return { entrada, caja: h('label', { class: 'block' }, h('span', { class: 'font-semibold' }, etiqueta), entrada) };
  };
  const nombre = campo('Nombre del color', v.nombre, { maxlength: '40' });
  const precio = campo('Precio en quetzales', v.precio === null ? '' : String(v.precio / 100), { inputmode: 'decimal' });
  const oferta = campo('Precio anterior (si hay oferta)', v.precioAntes ? String(v.precioAntes / 100) : '', { inputmode: 'decimal' });
  const unidades = campo('Unidades', v.id ? String(v.existencias) : '', { inputmode: 'numeric' });
  nombre.caja.setAttribute('data-solo-varias', '');
  const fotos = h('div', { class: 'flex flex-wrap gap-2' });
  const archivo = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'sr-only' });
  const caja = h('div', { class: 'rounded-3xl border-2 border-noche/20 bg-white p-4' },
    h('div', { class: 'grid items-end gap-4 sm:grid-cols-2' }, nombre.caja, precio.caja, oferta.caja, unidades.caja),
    h('div', { class: 'mt-4 flex flex-wrap items-center gap-3' }, fotos,
      h('label', { class: 'inline-flex min-h-11 items-center font-semibold underline underline-offset-4 has-focus-visible:outline-3 has-focus-visible:outline-morado' }, h('span', { 'data-texto-foto': true }, 'Agregar más fotos'), archivo),
      h('button', { type: 'button', class: 'ml-auto min-h-11 font-semibold text-alerta underline underline-offset-4', 'data-quitar': true, click: () => { editadas = editadas.filter((x) => x !== e); caja.remove(); ajustar(); } }, 'Quitar color')));
  const e: Editada = { id: v.id, antes: v.existencias, fotos: [...v.fotos], caja, nombre: nombre.entrada, precio: precio.entrada, oferta: oferta.entrada, unidades: unidades.entrada };
  const pintar = () => fotos.replaceChildren(...e.fotos.map((f) =>
    h('span', { class: 'relative' }, h('img', { src: mini(f), alt: '', class: 'size-18 rounded-xl object-cover' }),
      h('button', { type: 'button', class: 'absolute -right-2 -top-2 grid size-8 place-items-center rounded-full border-2 border-noche bg-white font-bold', 'aria-label': 'Quitar foto', click: () => { e.fotos = e.fotos.filter((x) => x !== f); pintar(); } }, '×'))));
  archivo.addEventListener('change', async () => {
    const elegidas = [...(archivo.files ?? [])];
    archivo.value = '';
    for (const a of elegidas) { const f = await subir(a); if (f) { e.fotos.push(f); pintar(); } }
  });
  pintar();
  editadas.push(e);
  lista.append(caja);
  ajustar();
}

const otra = () => agregar({ id: '', nombre: '', precio: aCentavos(editadas[0]?.precio.value ?? ''), existencias: 0, fotos: [] });
$('[data-agregar-color]').addEventListener('click', () => { otra(); editadas[editadas.length - 1]?.nombre.focus(); });
for (const o of opciones) o.addEventListener('change', () => {
  if (clase() === 'uno' && editadas.length > 1) {
    const sobran = editadas.slice(1);
    const llenas = sobran.some((e) => e.id || e.nombre.value.trim() || e.fotos.length);
    if (llenas && !confirm(`Quedará solo ${editadas[0]!.nombre.value.trim() || 'la primera opción'} y se quitarán las demás. ¿Desea continuar?`)) { elegirClase(ultimaClase); return; }
    for (const e of sobran) e.caja.remove();
    editadas = editadas.slice(0, 1);
  }
  ultimaClase = clase();
  if (ultimaClase !== 'uno' && editadas.length < 2) otra();
  ajustar();
});
compartidas.addEventListener('change', ajustar);

/** «12», «7.5» o «7,5 cm» en milímetros; vacío = null, y -1 si no se entiende. */
const aMilimetros = (t: string) => {
  const n = t.trim().replace(/\s*cm\.?$/i, '').replace(',', '.');
  return !n ? null : /^\d+(\.\d)?$/.test(n) ? Math.round(Number(n) * 10) : -1;
};

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (guardar.disabled) return;
  const d = new FormData(form);
  const unidades = (t: string) => (/^\d+$/.test(t.trim()) ? Number(t) : null);
  if (clase() !== 'uno' && editadas.some((e) => !e.nombre.value.trim())) { mostrarError(`Escriba el nombre de cada ${clase()}.`); return; }
  const datos = {
    slug: inicial.slug, portada, video, nombre: d.get('nombre'), descripcion: d.get('descripcion'), categoria: d.get('categoria'),
    tipos: d.getAll('tipos'), edad: d.get('edad'), aviso: d.get('aviso'), preventa: d.get('preventa'), suavidad: Number(d.get('suavidad')) || null,
    tamano: aMilimetros(String(d.get('tamano'))),
    costo: String(d.get('costo')).trim() ? aCentavos(String(d.get('costo'))) ?? -1 : null,
    activo: d.has('activo'), destacado: d.has('destacado'), nuevo: d.has('nuevo'), estilos: clase() === 'estilo',
    totales: compartidas.checked ? unidades(totales.value) ?? -1 : null, totalesAntes: inicial.totales,
    variantes: editadas.map((e) => ({
      id: e.id, nombre: clase() !== 'uno' ? e.nombre.value : '', precio: aCentavos(e.precio.value), precioAntes: e.oferta.value.trim() ? aCentavos(e.oferta.value) ?? -1 : null, fotos: e.fotos,
      existencias: compartidas.checked ? e.antes : unidades(e.unidades.value), existenciasAntes: e.antes,
    })),
  };
  guardar.disabled = true;
  if (await enviar('POST', '/admin/api/productos/', datos)) location.assign('/admin/productos/?guardado');
  else guardar.disabled = false;
});

pintarPortada();
pintarVideo();
if (inicial.totales !== null) { compartidas.checked = true; totales.value = String(inicial.totales); }
for (const v of inicial.variantes) agregar(v);
if (inicial.totales !== null) { compartidas.checked = true; ajustar(); }
listo();
