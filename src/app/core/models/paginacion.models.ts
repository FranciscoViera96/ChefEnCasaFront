/** Respuesta paginada de GET /Receta. */
export interface RespuestaPaginada<T> {
  data: T[];
  totalRegistros: number;
  paginaActual: number;
  totalPaginas: number;
}
