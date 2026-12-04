// Contratos de AlmacenController.

/** Madurez de frutas y verduras: ajusta la caducidad estimada. */
export type EstadoMadurez = 'verde' | 'normal' | 'maduro';

/** POST /Almacen/agregar y /Almacen/agregar-lista (AgregarAlmacenDTO) */
export interface AgregarAlmacenRequest {
  usuarioId: string;
  ingredienteId: number;
  cantidad: number;
  unidadDeMedida: string;
  esPerecedero: boolean;
  /** Fecha ISO 8601 o null si no es perecedero. */
  fechaCaducidad: string | null;
}

/**
 * Lote de la despensa: GET /Almacen/{usuarioId} (AlmacenItemDTO).
 * La API normaliza la cantidad a gramos o mililitros.
 */
export interface ItemAlmacen {
  almacenId: string;
  ingredienteId: number;
  nombreIngrediente: string;
  imagenUrl: string;
  categoria: string;
  cantidadEnGramosOMl: number;
  esPerecedero: boolean;
  fechaCaducidad: string | null;
  estaVencido: boolean;
}

/** PUT /Almacen/{usuarioId}/{almacenId} (EditarLoteDTO). */
export interface EditarLoteRequest {
  cantidadEnGramosOMl: number;
  esPerecedero: boolean;
  /** `YYYY-MM-DD` o null si no es perecedero. */
  fechaCaducidad: string | null;
}
