import { barraSuave, opcionDe } from './barra';
import { $, listo } from './dom';

/** Cuestionario: una pregunta a la vez. Al responder, los squishies que no encajan se apagan. */
const raiz = $('[data-test]');
const resultado = $('[data-resultado]');
const rejilla = $('[data-rejilla-test]');
const tarjetas = [...rejilla.querySelectorAll<HTMLElement>('[data-producto]')];
const pasos = [...raiz.querySelectorAll<HTMLElement>('[data-paso]')];
const puntos = [...raiz.querySelectorAll<HTMLElement>('[data-punto]')];
const anterior = $<HTMLButtonElement>('[data-anterior]', raiz);
const terminar = $<HTMLButtonElement>('[data-terminar]', raiz);
const barra = $<HTMLInputElement>('#tope', raiz);
const dice = $('[data-dice]', raiz);
const zoe = $('[data-zoe-test]', raiz);
const topes = [25, 50, 75, Infinity];
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const espera = (ms: number) => new Promise((r) => setTimeout(r, quieto.matches ? 0 : ms));

const saludo = dice.textContent;
const respuestas: Record<string, string> = {};
let paso = 0;
let ocupado = false;

const tope = () => (paso === 2 ? topes[opcionDe(barra)] ?? Infinity : Infinity);

/** El presupuesto se respeta siempre; el tacto pesa más que la figura. */
function buscar(): { exactos: HTMLElement[]; parecidos: HTMLElement[] } {
  const cumple = (t: HTMLElement, dato: string, valor = '') => !valor || (t.dataset[dato] ?? '').split(' ').includes(valor);
  const puestos = tarjetas.filter((t) => Number(t.dataset.precio) <= tope() * 100)
    .map((t) => ({ t, puntos: Number(cumple(t, 'tipos', respuestas.tacto)) * 2 + Number(cumple(t, 'categorias', respuestas.tema)) }))
    .sort((a, b) => b.puntos - a.puntos || Number(a.t.dataset.orden) - Number(b.t.dataset.orden));
  return { exactos: puestos.filter((p) => p.puntos === 3).map((p) => p.t), parecidos: puestos.slice(0, 3).map((p) => p.t) };
}

function pintar(): void {
  const { exactos, parecidos } = buscar();
  const siguen = new Set((exactos.length ? exactos : parecidos).map((t) => t.dataset.slug));
  for (const m of raiz.querySelectorAll<HTMLElement>('[data-mini]')) m.classList.toggle('fuera', !siguen.has(m.dataset.mini));
  $('[data-quedan]', raiz).textContent = exactos.length ? `${exactos.length} ${exactos.length === 1 ? 'squishy' : 'squishies'} en juego`
    : parecidos.length ? 'Los más parecidos' : 'Ninguno en ese precio';
  const n = topes[opcionDe(barra)] ?? Infinity;
  const texto = n === Infinity ? 'Sin límite' : `Hasta Q${n}`;
  $('[data-tope]', raiz).textContent = texto;
  barra.setAttribute('aria-valuetext', texto);
}

function hablar(texto: string): void {
  dice.textContent = texto;
  for (const [e, clase] of [[dice, 'salta'], [zoe, 'brinca']] as const) {
    e.classList.remove(clase);
    void e.offsetWidth; // reinicia la animación
    e.classList.add(clase);
  }
}

function ir(n: number): void {
  paso = n;
  pasos.forEach((p, i) => { p.hidden = i !== n; });
  puntos.forEach((p, i) => p.classList.toggle('lleno', i <= n));
  anterior.hidden = n === 0;
  $('[data-paso-texto]', raiz).textContent = `Pregunta ${n + 1} de ${pasos.length}`;
  pintar();
  $('h2', pasos[n]).focus({ preventScroll: true });
  if (raiz.getBoundingClientRect().top < 0) raiz.scrollIntoView({ behavior: quieto.matches ? 'auto' : 'smooth' });
}

const marcar = (seccion: HTMLElement, elegida: Element | null) => {
  for (const b of seccion.querySelectorAll('.respuesta')) b.setAttribute('aria-pressed', String(b === elegida));
};

pasos.forEach((seccion, n) => seccion.addEventListener('click', (e) => {
  const boton = (e.target as Element).closest<HTMLButtonElement>('.respuesta');
  if (!boton || ocupado) return;
  ocupado = true;
  respuestas[seccion.dataset.paso!] = boton.dataset.valor ?? '';
  marcar(seccion, boton);
  hablar(boton.dataset.zoeDice ?? '');
  pintar();
  void espera(650).then(() => { ocupado = false; ir(n + 1); });
}));

barraSuave(barra, pintar);

anterior.addEventListener('click', () => {
  if (ocupado) return;
  // Al volver se retira la respuesta de esa pregunta: los squishies regresan al juego.
  const previa = pasos[paso - 1]!;
  delete respuestas[previa.dataset.paso!];
  marcar(previa, null);
  ir(paso - 1);
});

terminar.addEventListener('click', () => {
  if (ocupado) return;
  ocupado = true;
  hablar('¡Ya sé cuál va contigo!');
  void espera(1100).then(() => {
    ocupado = false;
    const { exactos, parecidos } = buscar();
    const elegidos = exactos.length ? exactos.slice(0, 3) : parecidos;
    for (const t of tarjetas) t.hidden = !elegidos.includes(t);
    rejilla.append(...elegidos);
    const titulo = $('[data-titulo-resultado]');
    titulo.textContent = exactos.length ? (elegidos.length === 1 ? 'Este va contigo' : 'Estos van contigo')
      : elegidos.length ? 'Estos son los más parecidos' : 'No tenemos squishies en ese precio por ahora';
    raiz.hidden = true;
    resultado.hidden = false;
    titulo.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: 'instant' });
  });
});

$('[data-repetir]', resultado).addEventListener('click', () => {
  for (const k of Object.keys(respuestas)) delete respuestas[k];
  for (const p of pasos) marcar(p, null);
  barra.value = '1';
  barra.dispatchEvent(new Event('input'));
  dice.textContent = saludo;
  resultado.hidden = true;
  raiz.hidden = false;
  scrollTo({ top: 0, behavior: 'instant' });
  ir(0);
});

listo();
