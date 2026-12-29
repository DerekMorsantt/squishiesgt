/** Dibuja los squishies de ejemplo como SVG, con el estilo del logo. */
import type { Arte } from '@/shared/tipos';

const TINTA = '#070130';

const circulo = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

/** Forma inflada: contorno oscuro, sombra abajo a la derecha y color arriba. */
const inflar = (d: string, base: string, sombra: string, g = 24) =>
  `<g stroke-linejoin="round"><path d="${d}" fill="${TINTA}" stroke="${TINTA}" stroke-width="${g + 20}"/>` +
  `<path d="${d}" fill="${sombra}" stroke="${sombra}" stroke-width="${g}"/>` +
  `<path d="${d}" fill="${base}" stroke="${base}" stroke-width="${g - 18}" transform="translate(-5 -7)"/></g>`;

const brillo = (x: number, y: number, giro = -35, s = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${s})" fill="#fff"><ellipse rx="24" ry="9"/><circle cx="-38" cy="3" r="6"/></g>`;

const cara = (x: number, y: number, s = 1, separacion = 46) => {
  const ojo = (dx: number) =>
    `<g transform="translate(${dx} 0)"><ellipse rx="19" ry="26" fill="#fff" stroke="${TINTA}" stroke-width="4"/>` +
    `<ellipse cx="-4" rx="15" ry="25" fill="${TINTA}"/><circle cx="-5" cy="-9" r="6" fill="#fff"/><circle cx="-1" cy="4" r="3" fill="#fff"/></g>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">${ojo(-separacion)}${ojo(separacion)}` +
    `<ellipse cx="${-separacion - 28}" cy="34" rx="15" ry="10" fill="#ff7cc3" opacity=".75"/><ellipse cx="${separacion + 28}" cy="34" rx="15" ry="10" fill="#ff7cc3" opacity=".75"/>` +
    `<path d="M-11 22H11C11 38 -11 38 -11 22Z" fill="#ff7cc3" stroke="${TINTA}" stroke-width="5" stroke-linejoin="round"/></g>`;
};

const puntos = (lista: [number, number][], dibujo: (x: number, y: number, i: number) => string) =>
  lista.map(([x, y], i) => dibujo(x, y, i)).join('');

const figuras: Record<Arte['figura'], (b: string, s: string) => string> = {
  nube: (b, s) =>
    inflar('M112 310C58 310 44 258 78 230C60 178 108 144 150 160C172 104 256 100 280 156C330 144 366 190 342 234C374 264 350 310 302 310Z', b, s) +
    brillo(206, 130, -14) + brillo(106, 190, -50, 0.8) + cara(208, 230),
  estrella: (b, s) =>
    inflar('M200 82L236 162L322 172L258 230L276 316L200 272L124 316L142 230L78 172L164 162Z', b, s, 46) +
    brillo(192, 112, -62, 0.8) + cara(200, 212, 0.86),
  gato: (b, s) =>
    inflar('M94 316C60 316 58 240 82 200L92 122L146 158C180 148 220 148 254 158L308 122L318 200C342 240 340 316 306 316Z', b, s) +
    '<path d="M100 148L128 170L102 184ZM300 148L272 170L298 184Z" fill="#ff9ed2" stroke="#ff9ed2" stroke-width="8" stroke-linejoin="round"/>' +
    brillo(168, 176, -12, 0.8) + cara(200, 238) +
    `<path d="M66 246L92 250M64 272L92 270M334 246L308 250M336 272L308 270" stroke="${TINTA}" stroke-width="5" stroke-linecap="round"/>`,
  oso: (b, s) =>
    inflar(circulo(116, 136, 30), b, s) + inflar(circulo(284, 136, 30), b, s) +
    '<circle cx="114" cy="134" r="19" fill="#ff9ed2"/><circle cx="286" cy="134" r="19" fill="#ff9ed2"/>' +
    inflar('M200 132C296 132 326 200 322 254C318 306 280 318 200 318C120 318 82 306 78 254C74 200 104 132 200 132Z', b, s) +
    '<ellipse cx="200" cy="254" rx="44" ry="32" fill="#fff" opacity=".55"/>' + brillo(146, 164, -32) + cara(200, 224),
  rana: (b, s) =>
    inflar(circulo(132, 138, 34), b, s) + inflar(circulo(268, 138, 34), b, s) +
    inflar('M200 152C304 152 334 206 328 254C322 304 284 316 200 316C116 316 78 304 72 254C66 206 96 152 200 152Z', b, s) +
    puntos([[132, 136], [268, 136]], (x, y) => `<ellipse cx="${x}" cy="${y}" rx="26" ry="30" fill="#fff" stroke="${TINTA}" stroke-width="4"/><ellipse cx="${x - 4}" cy="${y}" rx="19" ry="27" fill="${TINTA}"/><circle cx="${x - 6}" cy="${y - 10}" r="7" fill="#fff"/><circle cx="${x}" cy="${y + 6}" r="3.5" fill="#fff"/>`) +
    `<path d="M148 226C166 262 234 262 252 226" fill="none" stroke="${TINTA}" stroke-width="9" stroke-linecap="round"/>` +
    '<ellipse cx="112" cy="236" rx="20" ry="13" fill="#ff7cc3" opacity=".8"/><ellipse cx="288" cy="236" rx="20" ry="13" fill="#ff7cc3" opacity=".8"/>' + brillo(200, 178, 0, 0.8),
  pulpo: (b, s) =>
    inflar('M96 226C96 136 150 100 200 100C250 100 304 136 304 226C304 258 334 268 334 294C334 320 298 324 282 298C274 330 232 334 226 302C220 334 180 334 174 302C168 334 126 330 118 298C102 324 66 320 66 294C66 268 96 258 96 226Z', b, s) +
    brillo(150, 136, -38) + cara(200, 206),
  fresa: (b, s) =>
    inflar('M200 332C156 332 84 246 88 188C92 142 144 132 200 146C256 132 308 142 312 188C316 246 244 332 200 332Z', b, s) +
    puntos([[128, 178], [272, 178], [200, 178], [112, 218], [290, 218], [160, 296], [240, 296], [200, 312]], (x, y) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="8" fill="#ffe34d"/>`) +
    inflar('M200 144C172 150 144 142 130 122C156 118 170 110 176 92L200 112L224 92C230 110 244 118 270 122C256 142 228 150 200 144Z', '#a6e62e', '#6fb511', 20) + cara(200, 236, 0.92),
  aguacate: (b, s) =>
    inflar('M200 80C242 80 256 124 272 170C290 210 318 234 318 270C318 318 264 334 200 334C136 334 82 318 82 270C82 234 110 210 128 170C144 124 158 80 200 80Z', b, s) +
    '<path d="M200 102C230 102 238 138 254 178C270 214 294 238 294 268C294 304 250 314 200 314C150 314 106 304 106 268C106 238 130 214 146 178C162 138 170 102 200 102Z" fill="#eef9a4"/>' +
    `<circle cx="200" cy="268" r="38" fill="#a8652f" stroke="${TINTA}" stroke-width="7"/>` + brillo(188, 250, -30, 0.5) + cara(200, 186, 0.72, 40),
  dona: (b, s) =>
    `<mask id="m"><path d="M0 0H400V400H0Z" fill="#fff"/><circle cx="200" cy="190" r="26" fill="#000"/></mask><g mask="url(#m)">` +
    inflar(circulo(200, 206, 122), '#f2bd73', '#d18f3c') +
    `<path d="M200 98C262 98 306 142 308 196C310 226 296 222 290 242C284 266 268 252 254 274C240 296 222 280 204 298C186 314 172 288 152 284C128 280 130 256 112 246C92 234 94 214 94 196C96 142 138 98 200 98Z" fill="${b}" stroke="${s}" stroke-width="7"/>` +
    puntos([[142, 138], [184, 120], [236, 128], [274, 164], [112, 186], [278, 210], [250, 150], [128, 162]], (x, y, i) => `<path d="M-9 0H9" transform="translate(${x} ${y}) rotate(${i * 47})" stroke="${['#ffe34d', '#fff', '#7a1fd1', '#a6fa03'][i % 4]}" stroke-width="8" stroke-linecap="round"/>`) +
    `<circle cx="200" cy="190" r="31" fill="none" stroke="${TINTA}" stroke-width="10"/></g>` + cara(200, 256, 0.64, 58),
  pan: (b, s) =>
    inflar('M100 160C66 142 80 98 130 100L270 100C320 98 334 142 300 160L300 304C300 320 292 326 276 326L124 326C108 326 100 320 100 304Z', b, s) +
    '<path d="M118 164C94 146 102 116 134 118L266 118C298 116 306 146 282 164L282 298C282 306 278 308 270 308L130 308C122 308 118 306 118 298Z" fill="#fff1cf"/>' +
    brillo(150, 138, -10, 0.7) + cara(200, 226, 0.92),
  fantasma: (b, s) =>
    inflar('M96 306L96 202C96 130 144 92 200 92C256 92 304 130 304 202L304 306C304 332 272 332 262 308C252 332 214 332 200 308C186 332 148 332 138 308C128 332 96 332 96 306Z', b, s) +
    brillo(150, 132, -40) + cara(200, 206),
  hongo: (b, s) =>
    inflar('M148 226L252 226C256 270 276 332 200 332C124 332 144 270 148 226Z', '#fff3dc', '#e3cba0') +
    inflar('M72 214C66 130 128 84 200 84C272 84 334 130 328 214C328 234 292 238 200 238C108 238 72 234 72 214Z', b, s) +
    '<g fill="#fff"><ellipse cx="200" cy="120" rx="30" ry="22"/><ellipse cx="116" cy="178" rx="20" ry="26"/><ellipse cx="284" cy="178" rx="20" ry="26"/><ellipse cx="200" cy="206" rx="22" ry="16"/></g>' +
    brillo(142, 122, -38, 0.7) + cara(200, 280, 0.6),
};

export function dibujar({ figura, base, sombra }: Arte): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="16 46 368 316" width="736" height="632">${figuras[figura](base, sombra)}</svg>`;
}
