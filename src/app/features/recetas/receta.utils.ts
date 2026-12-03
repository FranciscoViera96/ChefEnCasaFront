/** Imagen local usada cuando la receta no trae una (funciona sin conexión). */
export const IMAGEN_RECETA_POR_DEFECTO = 'img/receta-placeholder.svg';

interface FlagsDieta {
  esVegano?: boolean;
  esVegetariano?: boolean;
  esSinGluten?: boolean;
}

/** Etiqueta principal de dieta de una receta. */
export function etiquetaDieta(receta: FlagsDieta): string {
  if (receta.esVegano) return '100% Vegano';
  if (receta.esVegetariano) return 'Vegetariano';
  if (receta.esSinGluten) return 'Sin Gluten';
  return 'Receta Tradicional';
}

/**
 * Dificultad estimada por tiempo de preparación.
 * TODO: la API no expone dificultad; esto es solo una aproximación.
 */
export function dificultadReceta(tiempoMinutos: number): string {
  return tiempoMinutos > 60 ? 'Media' : 'Fácil';
}
