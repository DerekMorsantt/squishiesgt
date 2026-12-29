/**
 * Barra que sigue al dedo o al ratón sin saltos y, al soltarla, se acomoda en la opción más cercana.
 * El `<input type="range">` lleva `step="any"`; las opciones son los números enteros.
 */
export const opcionDe = (barra: HTMLInputElement): number => Math.round(Number(barra.value));

export function barraSuave(barra: HTMLInputElement, alElegir: (opcion: number) => void): void {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  let cuadro = 0;
  let ultima = opcionDe(barra);

  const avisar = () => {
    const n = opcionDe(barra);
    if (n !== ultima) alElegir((ultima = n));
  };

  function acomodar(meta: number): void {
    cancelAnimationFrame(cuadro);
    const desde = Number(barra.value);
    const inicio = performance.now();
    const mover = (ahora: number) => {
      const t = quieto.matches ? 1 : Math.min(1, Math.max(0, (ahora - inicio) / 180));
      barra.value = String(t === 1 ? meta : desde + (meta - desde) * (1 - (1 - t) ** 3));
      if (t < 1) cuadro = requestAnimationFrame(mover);
    };
    mover(inicio);
  }

  barra.addEventListener('pointerdown', () => cancelAnimationFrame(cuadro));
  barra.addEventListener('input', () => { cancelAnimationFrame(cuadro); avisar(); });
  barra.addEventListener('change', () => acomodar(opcionDe(barra)));

  // Con el teclado se avanza una opción completa.
  barra.addEventListener('keydown', (e) => {
    const [min, max] = [Number(barra.min), Number(barra.max)];
    const meta = { ArrowLeft: ultima - 1, ArrowDown: ultima - 1, PageDown: ultima - 1, ArrowRight: ultima + 1, ArrowUp: ultima + 1, PageUp: ultima + 1, Home: min, End: max }[e.key];
    if (meta === undefined) return;
    e.preventDefault();
    const n = Math.min(max, Math.max(min, meta));
    cancelAnimationFrame(cuadro);
    barra.value = String(n);
    avisar();
  });
}
