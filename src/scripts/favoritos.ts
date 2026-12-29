/** Los favoritos se guardan solo en este dispositivo. */
const CLAVE = 'squishiesgt:favoritos';
let memoria: string[] = [];

function leer(): string[] {
  try {
    const d: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    return Array.isArray(d) ? d.filter((x) => typeof x === 'string') : [];
  } catch { return memoria; }
}

function pintar(): void {
  const lista = leer();
  for (const b of document.querySelectorAll<HTMLElement>('[data-favorito]')) b.setAttribute('aria-pressed', String(lista.includes(b.dataset.favorito ?? '')));
  const pagina = document.querySelector<HTMLElement>('[data-favoritos]');
  if (!pagina) return;
  let total = 0;
  for (const t of pagina.querySelectorAll<HTMLElement>('[data-producto]')) {
    t.hidden = !lista.includes(t.dataset.slug ?? '');
    if (!t.hidden) total++;
  }
  pagina.querySelector<HTMLElement>('[data-sin-favoritos]')!.hidden = total > 0;
}

document.addEventListener('click', (e) => {
  const slug = (e.target as Element).closest<HTMLElement>('[data-favorito]')?.dataset.favorito;
  if (!slug) return;
  const lista = leer();
  memoria = lista.includes(slug) ? lista.filter((s) => s !== slug) : [...lista, slug];
  try { localStorage.setItem(CLAVE, JSON.stringify(memoria)); } catch { /* navegación privada */ }
  pintar();
});
window.addEventListener('storage', pintar);
window.addEventListener('pageshow', pintar);
pintar();
