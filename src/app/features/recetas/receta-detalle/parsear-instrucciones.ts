/**
 * Convierte el texto `instrucciones` de la API en una lista de pasos.
 * Prioriza los saltos de línea; si viene todo en una línea, separa por
 * puntos sin romper decimales como "1.5 tazas".
 */
export function parsearInstrucciones(texto?: string | null): string[] {
  if (!texto || !texto.trim()) return [];

  let partes = texto
    .split(/\r?\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  if (partes.length <= 1) {
    partes = texto
      .split(/(?<=[a-zñáéíóúA-ZÑÁÉÍÓÚ)\]"'])\.\s+/)
      .map((p) => p.trim().replace(/\.$/, ''))
      .filter((p) => p.length > 0);
  }

  return partes;
}
