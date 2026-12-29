export const json = (datos: unknown, status = 200) => Response.json(datos, { status });
export const falla = (mensaje: string, status = 400) => json({ mensaje }, status);

/** Lee JSON con un tamaño máximo. null si no es válido. */
export async function leerJson(request: Request, maximo = 50_000): Promise<Record<string, unknown> | null> {
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return null;
  const texto = await request.text();
  if (texto.length > maximo) return null;
  try {
    const d: unknown = JSON.parse(texto);
    return d && typeof d === 'object' && !Array.isArray(d) ? (d as Record<string, unknown>) : null;
  } catch { return null; }
}
