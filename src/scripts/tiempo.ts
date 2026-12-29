import { tiempoEntrega } from '@/shared/llegada';

/** El tiempo de Forza depende del día en que se visita la página, no del día en que se publicó. */
for (const el of document.querySelectorAll('[data-tiempo-forza]')) el.textContent = tiempoEntrega('forza', new Date());
