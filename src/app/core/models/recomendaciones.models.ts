// Contratos de GET /Receta/recomendadas y de ListaCompraController.
import { IngredienteFaltante } from './cocina.models';

/** Receta recomendada según la despensa (RecetaRecomendadaDTO). */
export interface RecetaRecomendada {
  recetaId: number;
  titulo: string;
  imagenUrl: string;
  tiempoMinutos: number;
  calorias: number;
  esVegano: boolean;
  esVegetariano: boolean;
  cantidadLikes: number;
  /** 0 a 100: cuánto de la receta cubre la despensa (considerando cantidades). */
  cobertura: number;
  puedeCocinarse: boolean;
  ingredientesTotales: number;
  ingredientesCompletos: number;
  faltantes: IngredienteFaltante[];
  /** Ingredientes de la despensa que usa y vencen pronto. */
  ingredientesPorVencer: string[];
}

/** GET /Receta/recomendadas?usuarioId= (RecomendacionesDTO). */
export interface Recomendaciones {
  /** Cobertura mínima (%) que definió el administrador. */
  umbralCobertura: number;
  diasPorVencer: number;
  recetas: RecetaRecomendada[];
}

/** Ítem de la lista de compras (ItemListaCompraDTO). */
export interface ItemListaCompra {
  detalleId: number;
  ingredienteId: number;
  nombre: string;
  imagenUrl: string;
  categoria: string;
  /** g o ml; 0 = "a gusto". */
  cantidad: number;
  unidadMedidaSugerida: string;
  comprado: boolean;
}

/** GET /ListaCompra/{usuarioId} (ListaCompraDTO). */
export interface ListaCompra {
  /** null si el usuario no tiene una lista abierta. */
  listaCompraId: number | null;
  fechaCreacion: string | null;
  items: ItemListaCompra[];
}

/** POST /ListaCompra/agregar-faltantes (AgregarFaltantesDTO). */
export interface AgregarFaltantesRequest {
  usuarioId: string;
  items: { ingredienteId: number; cantidadFaltante: number; unidadMedidaSugerida: string }[];
}
