import { $ } from './dom';
import { misPedidos } from './pedidos';
import { tarjeta } from './tarjeta-pedido';

const raiz = $('[data-mis-pedidos]');
void misPedidos().then((lista) => {
  $('[data-lista]', raiz).replaceChildren(...lista.map((p) => tarjeta(p)));
  $('[data-ninguno]', raiz).hidden = lista.length > 0;
}).catch(() => { $('[data-fallo]', raiz).hidden = false; });
