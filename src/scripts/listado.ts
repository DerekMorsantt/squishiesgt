const raiz = document.querySelector<HTMLElement>('[data-listado]');
if (raiz) {
  const form = raiz.querySelector<HTMLFormElement>('[data-filtros]')!;
  const rejilla = raiz.querySelector<HTMLElement>('[data-rejilla]')!;
  const conteo = raiz.querySelector<HTMLElement>('[data-conteo]')!;
  const vacio = raiz.querySelector<HTMLElement>('[data-vacio]')!;
  const fichas = [...raiz.querySelectorAll<HTMLButtonElement>('[data-ficha]')];
  const tarjetas = [...raiz.querySelectorAll<HTMLElement>('[data-producto]')];
  const buscar = form.elements.namedItem('buscar') as HTMLInputElement;
  const orden = form.elements.namedItem('orden') as HTMLSelectElement | null;
  const disponible = form.elements.namedItem('disponible') as HTMLInputElement;
  const botonesTipo = [...raiz.querySelectorAll<HTMLButtonElement>('[data-tipo]')];
  let categoria = '';
  let tipo = '';
  const botonesPrecio = [...raiz.querySelectorAll<HTMLButtonElement>('[data-hasta]')];
  let hasta = '';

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
        (!tipo || (t.dataset.tipos ?? '').split(' ').includes(tipo)) &&
        (!hasta || (!!t.dataset.precio && num(t, 'precio') <= Number(hasta) * 100)) &&
        (!disponible.checked || t.dataset.disponible === 'true');
      t.hidden = !pasa;
      if (pasa) total++;
    }
    const signo = orden?.value === 'mayor' ? -1 : 1;
    rejilla.append(...[...tarjetas].sort((a, b) =>
      // Los que no tienen precio van al final en ambos órdenes.
      (orden?.value ? Number(!a.dataset.precio) - Number(!b.dataset.precio) || signo * (num(a, 'precio') - num(b, 'precio')) : 0) || num(a, 'orden') - num(b, 'orden')));
    for (const f of fichas) f.setAttribute('aria-pressed', String(f.dataset.ficha === categoria));
    for (const b of botonesTipo) b.setAttribute('aria-pressed', String(b.dataset.tipo === tipo));
    for (const b of botonesPrecio) b.setAttribute('aria-pressed', String(b.dataset.hasta === hasta));
    conteo.textContent = total === 1 ? '1 producto' : `${total} productos`;
    vacio.hidden = total > 0;

    const q = new URLSearchParams();
    if (buscar.value.trim()) q.set('buscar', buscar.value.trim());
    if (categoria) q.set('categoria', categoria);
    if (tipo) q.set('tipo', tipo);
    if (hasta) q.set('hasta', hasta);
    if (orden?.value) q.set('orden', orden.value);
    if (disponible.checked) q.set('disponible', '1');
    history.replaceState(null, '', q.size ? `?${q}` : location.pathname);
  };

  const inicial = new URLSearchParams(location.search);
  buscar.value = inicial.get('buscar') ?? '';
  if (orden) {
    orden.value = inicial.get('orden') ?? '';
    if (orden.selectedIndex < 0) orden.value = '';
  }
  disponible.checked = inicial.has('disponible');
  const pedida = inicial.get('categoria') ?? '';
  if (fichas.some((f) => f.dataset.ficha === pedida)) categoria = pedida;

  const tipoPedido = inicial.get('tipo') ?? '';
  if (botonesTipo.some((b) => b.dataset.tipo === tipoPedido)) tipo = tipoPedido;

  const hastaPedido = inicial.get('hasta') ?? '';
  if (botonesPrecio.some((b) => b.dataset.hasta === hastaPedido)) hasta = hastaPedido;

  form.addEventListener('input', aplicar);
  form.addEventListener('submit', (e) => { e.preventDefault(); buscar.blur(); });
  for (const f of fichas) f.addEventListener('click', () => { categoria = f.dataset.ficha ?? ''; aplicar(); });
  for (const b of botonesTipo) b.addEventListener('click', () => { tipo = tipo === b.dataset.tipo ? '' : b.dataset.tipo ?? ''; aplicar(); });
  for (const b of botonesPrecio) b.addEventListener('click', () => { hasta = hasta === b.dataset.hasta ? '' : b.dataset.hasta ?? ''; aplicar(); });
  raiz.querySelector('[data-limpiar]')?.addEventListener('click', () => { form.reset(); categoria = ''; tipo = ''; hasta = ''; aplicar(); buscar.focus(); });
  if (inicial.size) aplicar();
  if (inicial.has('buscar') && !buscar.value) buscar.focus();
}
