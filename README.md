# Squishiesgt

Tienda en línea de Squishiesgt, hecha con Astro, TypeScript y Tailwind CSS.

**Estado: vista previa.** Los productos, precios y tarifas de envío son de ejemplo. Los pedidos se guardan solo en el navegador de quien los hace y no llegan a nadie. GitHub Pages sirve para mostrar el avance, no para vender: su política no permite tiendas en línea. Las ventas reales empiezan con la fase de Cloudflare.

## Qué funciona

- Portada, catálogo con buscador y filtros, categorías y página de cada producto.
- Carrito que se conserva al cerrar la página.
- Compra sin crear cuenta, con revisión antes de confirmar.
- Entrega según el municipio: mensajero en la Ciudad de Guatemala y Forza en todo lo demás.
- Pago contra entrega o por transferencia previa, con referencia y comprobante.
- Página de seguimiento del pedido.

## Qué falta

- Servidor, base de datos y panel de administración.
- Recibir y guardar pedidos y comprobantes de verdad.
- Descontar existencias al vender.
- Pago con tarjeta y guías automáticas de Forza.

## Dónde se cambia cada cosa

| Quiero cambiar | Archivo |
| --- | --- |
| WhatsApp, redes, cuenta bancaria, tarifas de envío | `src/data/tienda.ts` |
| Municipios que atiende el mensajero | `src/data/tienda.ts`, en `cubreMensajero` |
| Productos, precios, existencias y categorías | `src/data/catalogo.ts` |
| Reglas de compra y validaciones | `src/shared/reglas.ts` |
| Colores y tipografía | `src/styles/global.css` |

Para usar una foto real, guardala en `public/productos/` y agregala a la variante: `fotos: ['productos/nube-lila-1.webp']`.

Nunca se guardan contraseñas ni claves en este repositorio.

## Trabajar en el proyecto

Requiere Node.js 22.23.4 o superior.

| Comando | Qué hace |
| --- | --- |
| `npm install` | Instala las dependencias |
| `npm run dev` | Abre la tienda en `http://localhost:4321` |
| `npm test` | Prueba las reglas de compra |
| `npm run build` | Revisa los tipos y compila |
| `npm run test:e2e` | Prueba compras completas en el navegador, sobre lo compilado |

## Publicación

Cada cambio en `main` se prueba y se publica con `.github/workflows/publicar.yml`. Hay que activarlo una vez en GitHub: **Settings → Pages → Source → GitHub Actions**. Con una cuenta gratuita, el repositorio debe ser público.
