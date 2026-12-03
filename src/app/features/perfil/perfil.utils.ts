/** Puntos que separan un nivel del siguiente (la API calcula nivel = puntos / 100 + 1). */
export const PUNTOS_POR_NIVEL = 100;

/** Avance dentro del nivel actual, entre 0 y 1. */
export function progresoNivel(puntosParaSiguienteNivel: number): number {
  const avance = (PUNTOS_POR_NIVEL - puntosParaSiguienteNivel) / PUNTOS_POR_NIVEL;
  return Math.min(1, Math.max(0, avance));
}
