/** Ingrediente del catálogo: GET /Ingredientes/... (IngredienteDTO) */
export interface Ingrediente {
  ingredienteId: number;
  nombreEspanol: string;
  nombreOriginal: string;
  imagenUrl: string;
  categoria: string;
  diasVidaUtilEstimada: number | null;
}
