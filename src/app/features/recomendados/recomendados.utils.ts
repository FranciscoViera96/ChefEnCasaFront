import { IngredienteFaltante, RecetaRecomendada } from '../../core/models';
import { formatearCantidad } from '../../core/utils/unidades';

/** Une los faltantes de varias recetas: el mismo ingrediente se suma una sola vez. */
export function combinarFaltantes(recetas: Pick<RecetaRecomendada, 'faltantes'>[]): IngredienteFaltante[] {
  const porId = new Map<number, IngredienteFaltante>();
  for (const receta of recetas) {
    for (const f of receta.faltantes) {
      const previo = porId.get(f.ingredienteId);
      porId.set(
        f.ingredienteId,
        previo ? { ...previo, cantidadFaltanteGramos: previo.cantidadFaltanteGramos + f.cantidadFaltanteGramos } : { ...f }
      );
    }
  }
  return [...porId.values()];
}

/** "Te falta: cilantro (20 g), huevo (50 g)". Muestra hasta `maximo` y resume el resto. */
export function textoFaltantes(faltantes: IngredienteFaltante[], maximo = 3): string {
  if (faltantes.length === 0) return '';
  const visibles = faltantes.slice(0, maximo).map((f) => {
    const cantidad = formatearCantidad(f.cantidadFaltanteGramos);
    return `${f.nombre} (${cantidad})`;
  });
  const resto = faltantes.length - visibles.length;
  return `Te falta: ${visibles.join(', ')}${resto > 0 ? ` y ${resto} más` : ''}`;
}

/** Color de la barra de cobertura: verde si está completa, ámbar si falta algo (nunca "error"). */
export function colorCobertura(cobertura: number): 'success' | 'warning' {
  return cobertura >= 100 ? 'success' : 'warning';
}
