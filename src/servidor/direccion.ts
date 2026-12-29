const principal = 'https://squishgt.com';
/** Direcciones que también llegan a la tienda. El dominio se conecta en Cloudflare, no en este repositorio. */
const otras = ['www.squishgt.com', 'squishiesgt.squishgt.workers.dev'];

/** Adónde llevar a quien entra por otra dirección, o null si ya está en la correcta. */
export const direccionPrincipal = (url: URL): string | null => (otras.includes(url.hostname) ? principal + url.pathname + url.search : null);
