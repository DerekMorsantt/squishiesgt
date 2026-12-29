export const maximoVideo = 25 * 1024 * 1024;

/** MP4 y MOV empiezan con una caja «ftyp». */
export const esVideo = (b: Uint8Array): boolean => String.fromCharCode(...b.slice(4, 8)) === 'ftyp';
