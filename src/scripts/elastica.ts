/**
 * La nube de la portada se agarra y se estira como un squishy.
 * Mientras se mueve, una malla dibujada en un lienzo reemplaza a la imagen;
 * al quedar quieta vuelve la imagen normal, que parpadea.
 * Sin WebGL queda el aplastado sencillo de las demás páginas.
 */
const COLUMNAS = 36;
const FILAS = 18;
const VERTICE = 'attribute vec2 p,t;varying vec2 v;void main(){v=t;gl_Position=vec4(p,0.,1.);}';
const COLOR = 'precision mediump float;varying vec2 v;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,v);}';

function lienzoDe(imagen: HTMLImageElement) {
  const lienzo = document.createElement('canvas');
  const gl = lienzo.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return null;
  const programa = gl.createProgram();
  for (const [tipo, codigo] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, COLOR]] as const) {
    const s = gl.createShader(tipo);
    if (!s) return null;
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    gl.attachShader(programa, s);
  }
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null;
  gl.useProgram(programa);

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imagen);
  for (const eje of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, eje, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  const uv = new Float32Array((COLUMNAS + 1) * (FILAS + 1) * 2);
  const indices: number[] = [];
  for (let f = 0, i = 0; f <= FILAS; f++) for (let c = 0; c <= COLUMNAS; c++) {
    uv[i++] = c / COLUMNAS;
    uv[i++] = f / FILAS;
    if (f === FILAS || c === COLUMNAS) continue;
    const a = f * (COLUMNAS + 1) + c;
    indices.push(a, a + 1, a + COLUMNAS + 1, a + 1, a + COLUMNAS + 2, a + COLUMNAS + 1);
  }
  const atributo = (nombre: string) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    const lugar = gl.getAttribLocation(programa, nombre);
    gl.enableVertexAttribArray(lugar);
    gl.vertexAttribPointer(lugar, 2, gl.FLOAT, false, 0, 0);
  };
  atributo('t');
  gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
  atributo('p'); // queda activo: es el único que cambia
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

  const puntos = new Float32Array(uv.length);
  return { lienzo, uv, puntos, dibujar(ancho: number, alto: number) {
    const densidad = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(ancho * densidad);
    const h = Math.round(alto * densidad);
    if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
    gl.viewport(0, 0, w, h);
    for (let i = 0; i < puntos.length; i += 2) {
      puntos[i] = (puntos[i]! / ancho) * 2 - 1;
      puntos[i + 1] = 1 - (puntos[i + 1]! / alto) * 2;
    }
    gl.bufferData(gl.ARRAY_BUFFER, puntos, gl.DYNAMIC_DRAW);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
  } };
}

/** Frena de a poco al llegar a una orilla: la nube se aplasta contra ella y nunca se corta. */
const orilla = (n: number, limite: number, margen: number) => {
  const pasa = n - (limite - margen);
  return pasa <= 0 ? n : limite - margen * Math.exp(-pasa / margen);
};

function preparar(cuerpo: HTMLElement, panel: HTMLElement, imagen: HTMLImageElement): void {
  const malla = lienzoDe(imagen);
  if (!malla) return;
  malla.lienzo.className = 'lienzo-nube';
  malla.lienzo.hidden = true;
  panel.append(malla.lienzo);
  cuerpo.classList.add('elastica');
  const pista = panel.querySelector<HTMLElement>('[data-pista]');
  if (pista) pista.hidden = false;

  // Silueta, para no agarrar las esquinas transparentes. Con algo de holgura para el dedo.
  const silueta = document.createElement('canvas');
  silueta.width = 186;
  silueta.height = 71;
  const ctx = silueta.getContext('2d', { willReadFrequently: true });
  ctx?.drawImage(imagen, 0, 0, 186, 71);
  const toca = (u: number, v: number) => !ctx || ctx.getImageData(Math.round(u * 185) - 6, Math.round(v * 70) - 6, 13, 13).data.some((n, i) => i % 4 === 3 && n > 40);

  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Estirón y aplastado, como fracción del ancho de la nube.
  const e = { x: 0, y: 0, vx: 0, vy: 0, p: 0, vp: 0 };
  const meta = { x: 0, y: 0, p: 0 };
  let agarre = { u: 0.5, v: 0.5 };
  let dedo: number | null = null;
  let inicio = { x: 0, y: 0 };
  let cuadro = 0;
  let antes = 0;

  function deformar(): void {
    const caja = panel.getBoundingClientRect();
    const r = cuerpo.getBoundingClientRect();
    const { uv, puntos } = malla!;
    const W = r.width;
    const H = r.height;
    const izquierda = r.left - caja.left;
    const piso = r.bottom - caja.top;
    const dx = e.x * W;
    const dy = e.y * W;
    const largo = Math.hypot(dx, dy) || 1;
    const nx = dx / largo;
    const ny = dy / largo;
    const angosta = Math.min(0.4, (largo / W) * 0.75);
    const gx = agarre.u * W;
    const gy = agarre.v * H;
    const radio = 2 * (0.27 * W) ** 2;
    for (let i = 0; i < uv.length; i += 2) {
      let x = uv[i]! * W;
      let y = uv[i + 1]! * H;
      const ox = x - gx;
      const oy = y - gy;
      const peso = Math.exp(-(ox * ox + oy * oy) / radio);
      const firme = 1 - uv[i + 1]! ** 5; // la base no se despega de la orilla
      const lado = ox * -ny + oy * nx; // al estirarse adelgaza, como si conservara su relleno
      x += dx * peso + ny * lado * angosta * peso;
      y += (dy * peso - nx * lado * angosta * peso) * firme;
      x = W / 2 + (x - W / 2) * (1 + 0.13 * e.p);
      y = H - (H - y) * (1 - 0.26 * e.p);
      const m = 26;
      x = orilla(x + izquierda, caja.width - 3, m);
      x = caja.width - orilla(caja.width - x, caja.width - 3, m);
      y += piso - H;
      y = caja.height - orilla(caja.height - y, caja.height - 3, m);
      puntos[i] = x;
      puntos[i + 1] = uv[i + 1] === 1 ? piso : Math.min(y, piso);
    }
    malla!.dibujar(caja.width, caja.height);
  }

  function resorte(dt: number): void {
    const suelta = dedo === null;
    const k = suelta ? 210 : 900;
    const c = quieto.matches ? 2 * Math.sqrt(k) : suelta ? 7.5 : 48;
    e.vx += ((meta.x - e.x) * k - e.vx * c) * dt;
    e.vy += ((meta.y - e.y) * k - e.vy * c) * dt;
    e.vp += ((meta.p - e.p) * 420 - e.vp * (quieto.matches ? 41 : 15)) * dt;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.p += e.vp * dt;
  }

  function animar(ahora: number): void {
    let resta = Math.min(0.05, (ahora - antes) / 1000);
    antes = ahora;
    for (; resta > 0; resta -= 1 / 240) resorte(Math.min(resta, 1 / 240));
    const energia = Math.abs(e.x) + Math.abs(e.y) + Math.abs(e.p) * 0.3 + (Math.abs(e.vx) + Math.abs(e.vy) + Math.abs(e.vp) * 0.3) * 0.06;
    if (dedo === null && energia < 0.002) {
      Object.assign(e, { x: 0, y: 0, vx: 0, vy: 0, p: 0, vp: 0 });
      cuadro = 0;
      malla!.lienzo.hidden = true;
      cuerpo.classList.remove('estirando');
      return;
    }
    deformar();
    if (malla!.lienzo.hidden) { malla!.lienzo.hidden = false; cuerpo.classList.add('estirando'); }
    cuadro = requestAnimationFrame(animar);
  }

  cuerpo.addEventListener('pointerdown', (ev) => {
    if (dedo !== null || ev.button !== 0) return;
    const r = cuerpo.getBoundingClientRect();
    const u = (ev.clientX - r.left) / r.width;
    const v = (ev.clientY - r.top) / r.height;
    if (u < 0 || u > 1 || v < 0 || v > 1 || !toca(u, v)) return;
    ev.preventDefault();
    cuerpo.classList.remove('saludando');
    dedo = ev.pointerId;
    pista?.classList.add('vista'); // ya descubrió que se estira
    cuerpo.setPointerCapture(dedo);
    agarre = { u, v };
    inicio = { x: ev.clientX, y: ev.clientY };
    Object.assign(meta, { x: 0, y: 0, p: 1 });
    if (!cuadro) { antes = performance.now(); cuadro = requestAnimationFrame(animar); }
  });
  cuerpo.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== dedo) return;
    const W = cuerpo.offsetWidth;
    const x = (ev.clientX - inicio.x) / W;
    const y = (ev.clientY - inicio.y) / W;
    const largo = Math.hypot(x, y);
    const maximo = 0.44;
    // Sigue al puntero y cada vez opone más resistencia.
    const f = largo > 0 ? (maximo * Math.tanh(largo / maximo)) / largo : 0;
    const alto = (cuerpo.offsetHeight / W) * (1 - agarre.v);
    meta.x = x * f;
    meta.y = Math.min(y * f, alto * 0.7);
    meta.p = Math.max(0, 1 - largo / 0.06);
  });
  const soltar = (ev: PointerEvent) => {
    if (ev.pointerId !== dedo) return;
    dedo = null;
    Object.assign(meta, { x: 0, y: 0, p: 0 });
  };
  cuerpo.addEventListener('pointerup', soltar);
  cuerpo.addEventListener('pointercancel', soltar);
  cuerpo.addEventListener('lostpointercapture', soltar);
  malla.lienzo.addEventListener('webglcontextlost', () => { malla.lienzo.remove(); cuerpo.classList.remove('elastica', 'estirando'); });
}

const cuerpo = document.querySelector<HTMLElement>('[data-nube]');
const panel = cuerpo?.closest<HTMLElement>('[data-panel-nube]');
const imagen = cuerpo?.querySelector<HTMLImageElement>('[data-zoe]');
/** Al entrar, Zoe levanta la mano derecha y saluda. */
async function saludar(zoe: HTMLElement): Promise<void> {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  await Promise.all([...zoe.querySelectorAll('img')].map((i) => i.decode()));
  await Promise.all(document.getAnimations().filter((a) => (a as CSSAnimation).animationName === 'asoma').map((a) => a.finished));
  if (zoe.classList.contains('estirando')) return;
  zoe.classList.add('saludando');
  zoe.querySelector('.zoe-mano')?.addEventListener('animationend', () => zoe.classList.remove('saludando'), { once: true });
}
if (cuerpo) void saludar(cuerpo).catch(() => { /* sin saludo, queda asomada */ });

if (cuerpo && panel && imagen) void imagen.decode().then(() => preparar(cuerpo, panel, imagen)).catch(() => { /* queda el aplastado sencillo */ });
