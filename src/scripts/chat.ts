import { enlaceWhatsApp } from '@/shared/whatsapp';
import { $ } from './dom';

const raiz = $('[data-chat]');
const recuadro = $('#recuadro-chat');
const boton = $('[data-abrir-chat]', raiz);
const texto = $<HTMLTextAreaElement>('#mensaje-chat');
const enviar = $<HTMLAnchorElement>('[data-enviar-chat]', raiz);

const mostrar = (abierto: boolean) => {
  recuadro.hidden = !abierto;
  boton.setAttribute('aria-expanded', String(abierto));
  if (abierto) texto.focus();
};
boton.addEventListener('click', (e) => { e.preventDefault(); mostrar(recuadro.hasAttribute('hidden')); });
$('[data-cerrar-chat]', raiz).addEventListener('click', () => { mostrar(false); boton.focus(); });
enviar.addEventListener('click', () => mostrar(false));
texto.addEventListener('input', () => { enviar.href = enlaceWhatsApp(texto.value.trim()); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !recuadro.hidden) { mostrar(false); boton.focus(); } });
document.addEventListener('click', (e) => { if (!recuadro.hidden && !raiz.contains(e.target as Node)) mostrar(false); });
