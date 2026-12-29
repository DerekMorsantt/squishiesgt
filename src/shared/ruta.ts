const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Agrega la carpeta donde vive el sitio: ruta('/catalogo/'). */
export const ruta = (camino: string) => `${base}/${camino.replace(/^\//, '')}`;
