import { $ } from './dom';

const form = $<HTMLFormElement>('[data-test]');
const resultado = $('[data-resultado]');
const rejilla = $('[data-rejilla-test]');
const tarjetas = [...rejilla.querySelectorAll<HTMLElement>('[data-producto]')];

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const d = new FormData(form);
  const pide = (k: string) => String(d.get(k) ?? '');
  const tacto = pide('tacto');
  const tema = pide('tema');
  const hasta = Number(pide('hasta')) * 100 || Infinity;
  const tiene = (t: HTMLElement, clave: string, valor: string) => !valor || (t.dataset[clave] ?? '').split(' ').includes(valor);
  // El presupuesto se respeta siempre; el tacto pesa más que la figura.
  const puestos = tarjetas.filter((t) => Number(t.dataset.precio) <= hasta)
    .map((t) => ({ t, puntos: Number(tiene(t, 'tipos', tacto)) * 2 + Number(tiene(t, 'categorias', tema)) }))
    .sort((a, b) => b.puntos - a.puntos || Number(a.t.dataset.orden) - Number(b.t.dataset.orden));
  const exactos = puestos.filter((p) => p.puntos === 3);
  const elegidos = (exactos.length ? exactos : puestos).slice(0, 3).map((p) => p.t);
  for (const t of tarjetas) t.hidden = !elegidos.includes(t);
  rejilla.append(...elegidos);
  $('[data-titulo-resultado]').textContent = exactos.length ? (elegidos.length === 1 ? 'Este va con usted' : 'Estos van con usted')
    : elegidos.length ? 'Estos son los más parecidos' : 'No tenemos squishies en ese precio por ahora';
  resultado.hidden = false;
  resultado.focus({ preventScroll: true });
  resultado.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
