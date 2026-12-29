/** Aparición al bajar. Sin JavaScript, o con movimiento reducido, todo se ve desde el inicio. */
if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const ver = new IntersectionObserver((entradas) => {
    let orden = 0;
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      const el = e.target as HTMLElement;
      el.style.setProperty('--turno', String(orden++));
      el.classList.replace('espera', 'entra');
      ver.unobserve(el);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const el of document.querySelectorAll<HTMLElement>('main [data-producto], [data-pasos-compra]')) {
    if (el.getBoundingClientRect().top < innerHeight) continue; // lo que ya se ve no se esconde
    el.classList.add('espera');
    ver.observe(el);
  }
}

/** La foto del producto salta hacia el carrito, y el carrito rebota al recibirla. */
export async function volarAlCarrito(origen: Element): Promise<void> {
  const foto = origen.closest('[data-producto]')?.querySelector('img');
  const destino = document.querySelector('header [data-abrir-carrito]');
  if (!foto || !destino || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = foto.getBoundingClientRect();
  const b = destino.getBoundingClientRect();
  const copia = foto.cloneNode() as HTMLImageElement;
  copia.className = 'pointer-events-none fixed z-50 rounded-[2rem] border-[2.5px] border-noche object-cover';
  Object.assign(copia.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  document.body.append(copia);
  const x = b.left + b.width / 2 - (a.left + a.width / 2);
  const y = b.top + b.height / 2 - (a.top + a.height / 2);
  await copia.animate([
    { transform: 'none' },
    { transform: 'scale(0.62, 0.5)', offset: 0.18 },
    { transform: `translate(${x * 0.45}px, ${Math.min(y * 0.8, -60)}px) scale(0.42, 0.5) rotate(-10deg)`, offset: 0.6 },
    { transform: `translate(${x}px, ${y}px) scale(0.1) rotate(8deg)` },
  ], { duration: 750, easing: 'cubic-bezier(0.45, 0, 0.3, 1)' }).finished.catch(() => {});
  copia.remove();
}
