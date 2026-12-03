// Contratos de CocinaController.

/** POST /Cocina/preparar (CocinarDTO) */
export interface CocinarRequest {
  usuarioId: string;
  recetaId: number;
}

/** Consumo de un ingrediente al cocinar (DetalleConsumoDTO). */
export interface DetalleConsumo {
  ingrediente: string;
  cantidadRequeridaGramos: number;
  stockAnteriorGramos: number;
  stockRestanteGramos: number;
  lotesConsumidos: number;
}

/** Respuesta de POST /Cocina/preparar (ResultadoCocinaDTO). */
export interface ResultadoCocina {
  mensaje: string;
  puntosObtenidos: number;
  resumenInventario: DetalleConsumo[];
}

/** Ingrediente que falta en la despensa (IngredienteFaltanteDTO). */
export interface IngredienteFaltante {
  ingredienteId: number;
  nombre: string;
  cantidadFaltanteGramos: number;
}

/** Respuesta de GET /Cocina/evaluar-faltantes/{recetaId}. */
export interface EvaluacionFaltantes {
  puedeCocinar: boolean;
  faltantes: IngredienteFaltante[];
}
