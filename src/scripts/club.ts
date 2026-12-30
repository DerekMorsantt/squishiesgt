import { miCuenta, pintarCuenta } from './cuenta';

const raiz = document.querySelector<HTMLElement>('[data-club]:has([data-conectado])');
if (raiz) void miCuenta().then((c) => pintarCuenta(raiz, c)).catch(() => { /* queda la invitación a entrar */ });
