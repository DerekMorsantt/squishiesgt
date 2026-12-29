const raiz = document.querySelector<HTMLElement>('[data-listado]');
if (raiz) {
  const form = raiz.querySelector<HTMLFormElement>('[data-filtros]')!;
  const rejilla = raiz.querySelector<HTMLElement>('[data-rejilla]')!;
  const conteo = raiz.querySelector<HTMLElement>('[data-conteo]')!;
  const vacio = raiz.querySelector<HTMLElement>('[data-vacio]')!;
  const fichas = [...raiz.querySelectorAll<HTMLButtonElement>('[data-ficha]')];
  const tarjetas = [...raiz.querySelectorAll<HTMLElement>('[data-producto]')];
  const buscar = form.elements.namedItem('buscar') as HTMLInputElement;
  const tamano = form.elements.namedItem('tamano') as HTMLSelectElement;
  const orden = form.elements.namedItem('orden') as HTMLSelectElement;
  const disponible = form.elements.namedItem('disponible') as HTMLInputElement;
  let categoria = '';

  const plano = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const num = (t: HTMLElement, clave: string) => Number(t.dataset[clave]);

  const aplicar = () => {
    const palabras = plano(buscar.value).split(/\s+/).filter(Boolean);
    let total = 0;
    for (const t of tarjetas) {
      const texto = plano(t.dataset.texto ?? '');
      const pasa =
        palabras.every((p) => texto.includes(p)) &&
        (!categoria || (t.dataset.categorias ?? '').split(' ').includes(categoria)) &&
        (!tamano.value || t.dataset.tamano === tamano.value) &&
        (!disponible.checked || t.dataset.disponible === 'true');
      t.hidden = !pasa;
      if (pasa) total++;
    }
    const signo = orden.value === 'mayor' ? -1 : 1;
    rejilla.append(...[...tarjetas].sort((a, b) =>
      (orden.value ? signo * (num(a, 'precio') - num(b, 'precio')) : 0) || num(a, 'orden') - num(b, 'orden')));
    for (const f of fichas) f.setAttribute('aria-pressed', String(f.dataset.ficha === categoria));
    conteo.textContent = total === 1 ? '1 producto' : `${total} productos`;
    vacio.hidden = total > 0;

    const q = new URLSearchParams();
    if (buscar.value.trim()) q.set('buscar', buscar.value.trim());
    if (categoria) q.set('categoria', categoria);
    if (tamano.value) q.set('tamano', tamano.value);
    if (orden.value) q.set('orden', orden.value);
    if (disponible.checked) q.set('disponible', '1');
    history.replaceState(null, '', q.size ? `?${q}` : location.pathname);
  };

  const inicial = new URLSearchParams(location.search);
  buscar.value = inicial.get('buscar') ?? '';
  tamano.value = inicial.get('tamano') ?? '';
  orden.value = inicial.get('orden') ?? '';
  if (tamano.selectedIndex < 0) tamano.value = '';
  if (orden.selectedIndex < 0) orden.value = '';
  disponible.checked = inicial.has('disponible');
  const pedida = inicial.get('categoria') ?? '';
  if (fichas.some((f) => f.dataset.ficha === pedida)) categoria = pedida;

  form.addEventListener('input', aplicar);
  form.addEventListener('submit', (e) => { e.preventDefault(); buscar.blur(); });
  for (const f of fichas) f.addEventListener('click', () => { categoria = f.dataset.ficha ?? ''; aplicar(); });
  raiz.querySelector('[data-limpiar]')?.addEventListener('click', () => { form.reset(); categoria = ''; aplicar(); buscar.focus(); });
  if (inicial.size) aplicar();
  if (inicial.has('buscar') && !buscar.value) buscar.focus();
}
