/**
 * El catálogo de la API (GET /Catalogos/unidades-medida) usa plurales que su
 * propio conversor (ConversionesMedidas) no reconoce: "Unidades", "Manojos",
 * "Porciones" y "Pizcas". Sin traducir, la API guarda la cantidad como gramos
 * (3 "Unidades" de tomate = 3 g en vez de 450 g).
 *
 * TODO (backend): aceptar los plurales en ConversionesMedidas y borrar este mapeo.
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
