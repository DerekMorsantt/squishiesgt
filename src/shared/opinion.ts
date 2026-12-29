export interface OpinionNueva { producto: string; nombre: string; estrellas: number; texto: string }

/** Revisa lo que escribe un cliente. El servidor usa la misma regla. */
export function validarOpinion(d: Record<string, unknown>): { opinion: OpinionNueva } | { mensaje: string } {
  const limpio = (v: unknown, maximo: number) => String(v ?? '').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, maximo);
  const estrellas = Number(d.estrellas);
  const opinion = { producto: String(d.producto ?? ''), nombre: limpio(d.nombre, 40).replace(/\n/g, ' '), estrellas, texto: limpio(d.texto, 600) };
  if (!Number.isInteger(estrellas) || estrellas < 1 || estrellas > 5) return { mensaje: 'Selecciona de una a cinco estrellas.' };
  if (opinion.nombre.length < 2) return { mensaje: 'Escribe tu nombre.' };
  if (opinion.texto.length < 5) return { mensaje: 'Escribe tu comentario.' };
  return { opinion };
}
