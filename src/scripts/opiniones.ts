import { validarOpinion } from '@/shared/opinion';
import { ruta } from '@/shared/ruta';
import { enlaceWhatsApp } from '@/shared/whatsapp';
import { $ } from './dom';
import { abrirFoto, reducir } from './foto';

const form = $<HTMLFormElement>('[data-opinar]');
const error = $('[data-error-opinion]', form);
const boton = $<HTMLButtonElement>('button', form);
const mostrar = (texto: string) => { error.textContent = texto; error.hidden = !texto; };

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (boton.disabled) return;
  const datos = new FormData(form);
  const r = validarOpinion(Object.fromEntries(datos));
  mostrar('mensaje' in r ? r.mensaje : '');
  if ('mensaje' in r) return;
  if (import.meta.env.PUBLIC_SERVIDOR !== '1') {
    const o = r.opinion;
    window.open(enlaceWhatsApp(`Hola, esta es mi opinión sobre ${form.dataset.titulo}.\n\n${o.estrellas} de 5 estrellas\n${o.texto}\n\n${o.nombre}`), '_blank', 'noopener');
    return;
  }
  boton.disabled = true;
  try {
    const foto = datos.get('foto');
    datos.delete('foto');
    if (foto instanceof File && foto.size) {
      const imagen = await abrirFoto(foto);
      if (!imagen) { mostrar('No pudimos leer esa foto. Usa una imagen JPG o PNG.'); return; }
      datos.set('foto', await reducir(imagen, 1200), 'foto.jpg'); // reducida y sin ubicación
    }
    const { pase, sinPase } = await import('./robot');
    const robot = await pase('opinion', $('[data-robot]', form));
    if (!robot) { mostrar(sinPase); return; }
    datos.set('robot', robot);
    const resp = await fetch(ruta('/api/opiniones/'), { method: 'POST', body: datos });
    if (resp.ok) { form.hidden = true; $('[data-gracias]').hidden = false; return; }
    mostrar(((await resp.json().catch(() => ({}))) as { mensaje?: string }).mensaje ?? 'No pudimos enviar tu comentario. Intenta de nuevo.');
  } catch {
    mostrar('No pudimos enviar tu comentario. Revisa tu conexión e intenta de nuevo.');
  } finally { boton.disabled = false; }
});
