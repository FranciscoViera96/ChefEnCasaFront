// Contratos de RecetaController.

/** Ítem del listado: GET /Receta (RecetaListDTO) */
export interface RecetaResumen {
  recetaId: number;
  titulo: string;
  imagenUrl: string;
  tiempoMinutos: number;
  calorias: number;
  esVegano: boolean;
  esVegetariano: boolean;
  cantidadLikes: number;
}

/** Ingrediente dentro del detalle (RecetaIngredienteDTO) */
export interface RecetaIngrediente {
  ingredienteId: number;
  nombre: string;
  imagenUrl: string;
  cantidad: number;
  unidadMedida: string;
}

/** GET /Receta/{id} (RecetaDetalleDTO) */
export interface RecetaDetalle {
  recetaId: number;
  titulo: string;
  resumen: string;
  instrucciones: string;
  imagenUrl: string;
  tiempoMinutos: number;
  porciones: number;
  calorias: number;
  carbohidratos: number;
  proteinas: number;
  grasas: number;
  esVegetariano: boolean;
  esVegano: boolean;
  esSinGluten: boolean;
  esSinLacteos: boolean;
  ingredientes: RecetaIngrediente[];
}
