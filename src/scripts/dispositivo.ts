const agente = navigator.userAgent;
export const iphone = /iPhone|iPad|iPod/.test(agente) || (agente.includes('Macintosh') && navigator.maxTouchPoints > 1);
/** Navegador dentro de una red social: no permite instalar ni recibir notificaciones. */
export const dentroDeApp = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview/i.test(agente);
