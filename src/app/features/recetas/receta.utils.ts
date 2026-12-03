/** Imagen usada cuando la receta no trae una. TODO: reemplazar por un asset local. */
export const IMAGEN_RECETA_POR_DEFECTO = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=800';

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
