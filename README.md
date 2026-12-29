# Squishgt

Tienda en línea de Squishgt, hecha con Astro, TypeScript y Tailwind CSS.

**Estado: vista previa.** Cada pedido se guarda en el navegador del cliente y llega a la tienda solo cuando él lo envía por WhatsApp. GitHub Pages sirve para mostrar el avance, no para vender: su política no permite tiendas en línea. Las ventas reales empiezan con la fase de Cloudflare.

## Qué funciona

- Portada, catálogo con buscador y filtros, categorías y página de cada producto.
- Carrito que se conserva al cerrar la página.
- Compra sin crear cuenta, con revisión antes de confirmar.
- Entrega según el departamento: mensajero en todo el departamento de Guatemala y Forza en los demás.
- Pago en efectivo al recibir o por transferencia: al recibir con mensajero, antes del envío con Forza.
- Opiniones de clientes sin crear cuenta. Con servidor se aprueban en el panel; en la vista previa llegan por WhatsApp.
- «Avíseme cuando haya» en los productos agotados y video opcional en cada producto.
- Página de seguimiento del pedido.

## Qué falta

- Poner en línea el servidor y el panel. Ya están programados y probados en local.
- Protección contra robots en los pedidos (Turnstile).
- Pago con tarjeta y guías automáticas de Forza.

## Dónde se cambia cada cosa

| Elemento | Archivo |
| --- | --- |
| WhatsApp, redes, cuenta bancaria, tarifas de envío | `src/data/tienda.ts` |
| Departamentos que atiende el mensajero | `src/data/tienda.ts`, en `cubreMensajero` |
| Productos, precios, existencias y categorías | `src/data/catalogo.ts` |
| Filtros por tipo (Crunch, NeeDoh, Espuma…) | `src/data/catalogo.ts`, en `tipos` |
| Reglas de compra y validaciones | `src/shared/reglas.ts` |
| Colores y tipografía | `src/styles/global.css` |

Cada foto va en `public/productos/` en dos tamaños: `nombre.webp` (1000 px) y `nombre-m.webp` (480 px). Un producto con `precio` en `null` se muestra como «Precio por confirmar».

Nunca se guardan contraseñas ni claves en este repositorio.

## Servidor y panel

El mismo código se compila de dos formas:

- `npm run build`: páginas fijas para GitHub Pages. No incluye el panel.
- `npm run build:nube`: tienda con servidor en Cloudflare, base de datos D1, fotos y comprobantes en R2 y panel en `/admin/`.

Los clientes nunca inician sesión. Consultan su pedido con un enlace que lleva una clave propia. En `/admin/` entra solo quien Cloudflare Access identifica y cuyo correo está en `ADMIN_CORREOS`; el servidor lo comprueba en cada solicitud.

Para publicarlo hacen falta estos valores, que se guardan en Cloudflare y nunca aquí: `ACCESS_EQUIPO`, `ACCESS_AUD`, `ADMIN_CORREOS`, `RESEND_CLAVE` y `AVISO_CORREO`. Access debe proteger `/admin` y todo lo que cuelga de ahí.

Cada pedido nuevo se avisa por correo a `AVISO_CORREO` mediante Resend. Sin dominio propio, Resend solo entrega al correo con el que se abrió la cuenta. El aviso no incluye datos personales del cliente.

Con servidor, los productos se administran en el panel. `src/data/catalogo.ts` solo alimenta la vista previa, además de las categorías y los tipos.

## Trabajar en el proyecto

Requiere Node.js 22.23.4 o superior.

| Comando | Qué hace |
| --- | --- |
| `npm install` | Instala las dependencias |
| `npm run dev` | Abre la tienda en `http://localhost:4321` |
| `npm test` | Prueba las reglas de compra |
| `npm run build` | Revisa los tipos y compila |
| `npm run test:e2e` | Prueba compras completas en el navegador, sobre lo compilado |
| `npm run test:nube` | Prueba el servidor y el panel con una base local nueva |

## Publicación

Cada cambio en `main` se prueba y se publica con `.github/workflows/publicar.yml`. Hay que activarlo una vez en GitHub: **Settings → Pages → Source → GitHub Actions**. Con una cuenta gratuita, el repositorio debe ser público.
