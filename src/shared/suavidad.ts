export const suavidades = ['Muy suave', 'Suave', 'Media', 'Firme'] as const;
export const nombreSuavidad = (n: number) => suavidades[n - 1] ?? '';
