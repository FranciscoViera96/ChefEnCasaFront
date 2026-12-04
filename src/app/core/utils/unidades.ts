/**
 * El catálogo de la API (GET /Catalogos/unidades-medida) usa plurales que su
 * propio conversor (ConversionesMedidas) no reconoce: "Unidades", "Manojos",
 * "Porciones" y "Pizcas". Sin traducir, la API guarda la cantidad como gramos
 * (3 "Unidades" de tomate = 3 g en vez de 450 g).
 *
 * La API ya acepta los plurales desde chefencasa-back#1. El mapeo se mantiene
 * para no depender de que el servidor esté actualizado; se puede borrar más adelante.
 */
const UNIDAD_RECONOCIDA_POR_API: Record<string, string> = {
  unidades: 'unidad',
  manojos: 'manojo',
  porciones: 'porción',
  pizcas: 'pizca'
};

/** Nombre de unidad que entiende el conversor de la API. */
export function unidadParaApi(unidad: string): string {
  return UNIDAD_RECONOCIDA_POR_API[unidad.trim().toLowerCase()] ?? unidad;
}

/**
 * Cantidad legible a partir de gramos o mililitros (la API normaliza todo a g/ml).
 * 0 significa "a gusto" (la receta no indica cantidad).
 */
export function formatearCantidad(gramos: number): string {
  if (!gramos || gramos <= 0) return 'a gusto';
  if (gramos >= 1000) {
    const kilos = Math.round(gramos / 100) / 10;
    return `${kilos.toLocaleString('es-CL')} kg`;
  }
  return `${Math.round(gramos).toLocaleString('es-CL')} g`;
}
