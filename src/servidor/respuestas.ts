export const json = (datos: unknown, status = 200) => Response.json(datos, { status });
export const falla = (mensaje: string, status = 400) => json({ mensaje }, status);

/**
 * Identifica a quien visita para limitar intentos. En IPv6 cuenta la red completa (/64):
 * cada conexión tiene millones de direcciones y podría cambiarla en cada intento.
 */
export function visitante(request: Request): string {
  const ip = (request.headers.get('CF-Connecting-IP') ?? '').toLowerCase();
  if (!ip.includes(':') || ip.startsWith('::ffff:')) return ip;
  const [inicio = '', fin] = ip.split('::');
  const a = inicio.split(':').filter(Boolean);
  const b = (fin ?? '').split(':').filter(Boolean);
  const grupos = fin === undefined ? a : [...a, ...Array<string>(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
  return `${grupos.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

/**
 * Lee el cuerpo sin guardar nunca más del máximo, diga lo que diga el navegador.
 * Lo que sobra se descarta hasta el final: cortar la conexión impediría que llegue el mensaje de error.
 */
export async function leerBytes(request: Request, maximo: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (Number(request.headers.get('Content-Length')) > maximo) return null;
  const partes: Uint8Array[] = [];
  let total = 0;
  const lector = request.body?.getReader();
  while (lector) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.byteLength;
    if (total > maximo) partes.length = 0;
    else partes.push(value);
  }
  if (total > maximo) return null;
  const todo = new Uint8Array(total);
  let i = 0;
  for (const p of partes) { todo.set(p, i); i += p.byteLength; }
  return todo;
}

/** Formulario con archivos. `false` si es demasiado grande, null si no es válido. */
export async function leerFormulario(request: Request, maximo: number): Promise<FormData | null | false> {
  const bytes = await leerBytes(request, maximo);
  if (!bytes) return false;
  return new Response(bytes, { headers: { 'Content-Type': request.headers.get('Content-Type') ?? '' } }).formData().catch(() => null);
}

/** Lee JSON con un tamaño máximo. null si no es válido. */
export async function leerJson(request: Request, maximo = 50_000): Promise<Record<string, unknown> | null> {
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return null;
  const bytes = await leerBytes(request, maximo);
  if (!bytes) return null;
  try {
    const texto = new TextDecoder().decode(bytes);
    const d: unknown = JSON.parse(texto);
    return d && typeof d === 'object' && !Array.isArray(d) ? (d as Record<string, unknown>) : null;
  } catch { return null; }
}
