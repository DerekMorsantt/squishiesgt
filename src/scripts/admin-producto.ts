import { aCentavos, enviar, mostrarError, listo } from './admin-comun';
import { $, h } from './dom';

interface Variante { id: string; nombre: string; precio: number | null; existencias: number; fotos: string[] }
interface Editada { id: string; antes: number; fotos: string[]; caja: HTMLElement; nombre: HTMLInputElement; precio: HTMLInputElement; unidades: HTMLInputElement }

const form = $<HTMLFormElement>('[data-producto]');
const inicial = JSON.parse(form.dataset.producto ?? '{}') as { slug: string; portada: string; totales: number | null; variantes: Variante[] };
const guardar = $<HTMLButtonElement>('[data-guardar]');
const lista = $('[data-variantes]');
const compartidas = $<HTMLInputElement>('[data-compartidas]');
const totales = $<HTMLInputElement>('input[name="totales"]');
const mini = (f: string) => `/${f.replace(/\.(webp|jpg)$/, '-m.$1')}`;
let portada = inicial.portada;
let editadas: Editada[] = [];
let subiendo = 0;

/** Reduce la foto en el teléfono antes de enviarla: sube rápido y no guarda la ubicación. */
async function reducir(imagen: ImageBitmap, lado: number): Promise<Blob> {
  const escala = Math.min(1, lado / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  const ctx = lienzo.getContext('2d')!;
  ctx.fillStyle = '#fff'; // las transparencias quedan en blanco
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  return new Promise((si, no) => lienzo.toBlob((b) => (b ? si(b) : no(new Error('foto'))), 'image/jpeg', 0.85));
}

async function subir(archivo: File): Promise<string | null> {
  subiendo++;
  guardar.disabled = true;
  guardar.textContent = 'Subiendo foto…';
  try {
    const imagen = await createImageBitmap(archivo, { imageOrientation: 'from-image' }).catch(() => null);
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

function ajustar(): void {
  const varias = editadas.length > 1;
  $('[data-compartir]').hidden = !varias;
  if (!varias) compartidas.checked = false;
  $('[data-total]').hidden = !compartidas.checked;
  for (const e of editadas) {
    e.caja.querySelector<HTMLElement>('[data-solo-varias]')!.hidden = !varias;
    e.caja.querySelector<HTMLElement>('[data-quitar]')!.hidden = !varias;
    e.unidades.closest('label')!.hidden = compartidas.checked;
  }
}

function agregar(v: Variante): void {
  const campo = (etiqueta: string, valor: string, extra: Record<string, string> = {}) => {
    const entrada = h('input', { class: 'campo', value: valor, ...extra });
    return { entrada, caja: h('label', { class: 'block' }, h('span', { class: 'font-semibold' }, etiqueta), entrada) };
  };
  const nombre = campo('Color', v.nombre, { maxlength: '40' });
  const precio = campo('Precio en quetzales', v.precio === null ? '' : String(v.precio / 100), { inputmode: 'decimal' });
  const unidades = campo('Unidades', v.id ? String(v.existencias) : '', { inputmode: 'numeric' });
  nombre.caja.setAttribute('data-solo-varias', '');
  const fotos = h('div', { class: 'flex flex-wrap gap-2' });
  const archivo = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'sr-only' });
  const caja = h('div', { class: 'rounded-3xl border-2 border-noche/20 bg-white p-4' },
    h('div', { class: 'grid gap-4 sm:grid-cols-3' }, nombre.caja, precio.caja, unidades.caja),
    h('div', { class: 'mt-4 flex flex-wrap items-center gap-3' }, fotos,
      h('label', { class: 'inline-flex min-h-11 items-center font-semibold underline underline-offset-4 has-focus-visible:outline-3 has-focus-visible:outline-morado' }, 'Agregar más fotos', archivo),
      h('button', { type: 'button', class: 'ml-auto min-h-11 font-semibold text-alerta underline underline-offset-4', 'data-quitar': true, click: () => { editadas = editadas.filter((x) => x !== e); caja.remove(); ajustar(); } }, 'Quitar color')));
  const e: Editada = { id: v.id, antes: v.existencias, fotos: [...v.fotos], caja, nombre: nombre.entrada, precio: precio.entrada, unidades: unidades.entrada };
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

$('[data-agregar-color]').addEventListener('click', () => {
  agregar({ id: '', nombre: '', precio: aCentavos(editadas[0]?.precio.value ?? ''), existencias: 0, fotos: [] });
  editadas[editadas.length - 1]?.nombre.focus();
});
compartidas.addEventListener('change', ajustar);

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (guardar.disabled) return;
  const d = new FormData(form);
  const unidades = (t: string) => (/^\d+$/.test(t.trim()) ? Number(t) : null);
  const datos = {
    slug: inicial.slug, portada, nombre: d.get('nombre'), descripcion: d.get('descripcion'), categoria: d.get('categoria'),
    tipos: d.getAll('tipos'), edad: d.get('edad'), aviso: d.get('aviso'),
    activo: d.has('activo'), destacado: d.has('destacado'), nuevo: d.has('nuevo'),
    totales: compartidas.checked ? unidades(totales.value) ?? -1 : null, totalesAntes: inicial.totales,
    variantes: editadas.map((e) => ({
      id: e.id, nombre: editadas.length > 1 ? e.nombre.value : '', precio: aCentavos(e.precio.value), fotos: e.fotos,
      existencias: compartidas.checked ? e.antes : unidades(e.unidades.value), existenciasAntes: e.antes,
    })),
  };
  guardar.disabled = true;
  if (await enviar('POST', '/admin/api/productos/', datos)) location.assign('/admin/productos/?guardado');
  else guardar.disabled = false;
});

pintarPortada();
if (inicial.totales !== null) { compartidas.checked = true; totales.value = String(inicial.totales); }
for (const v of inicial.variantes) agregar(v);
if (inicial.totales !== null) { compartidas.checked = true; ajustar(); }
listo();
