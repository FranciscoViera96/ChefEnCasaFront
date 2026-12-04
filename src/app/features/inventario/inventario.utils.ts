import { ItemAlmacen } from '../../core/models';
import { diasRestantes } from '../../core/utils/caducidad';

/** Días que se consideran "por vencer" (igual que Recomendados.DiasPorVencer en la API). */
export const DIAS_POR_VENCER = 3;

export interface SeccionesDespensa {
  vencidos: ItemAlmacen[];
  porVencer: ItemAlmacen[];
  resto: ItemAlmacen[];
}

/**
 * Separa la despensa por urgencia. Cada sección va ordenada por caducidad
 * (lo que vence antes, primero); lo no perecedero o sin fecha va al final, por nombre.
 */
export function seccionarDespensa(items: ItemAlmacen[], hoy: Date = new Date(), diasPorVencer = DIAS_POR_VENCER): SeccionesDespensa {
  const conDias = items.map((item) => ({ item, dias: item.esPerecedero ? diasRestantes(item.fechaCaducidad, hoy) : null }));
  conDias.sort((a, b) => {
    if (a.dias === null && b.dias === null) return a.item.nombreIngrediente.localeCompare(b.item.nombreIngrediente, 'es');
    if (a.dias === null) return 1;
    if (b.dias === null) return -1;
    return a.dias - b.dias;
  });

  const secciones: SeccionesDespensa = { vencidos: [], porVencer: [], resto: [] };
  for (const { item, dias } of conDias) {
    if (dias !== null && dias < 0) secciones.vencidos.push(item);
    else if (dias !== null && dias <= diasPorVencer) secciones.porVencer.push(item);
    else secciones.resto.push(item);
  }
  return secciones;
}

/**
 * Valida lo ingresado al editar un lote. Devuelve el error a mostrar, o null si está bien.
 * La cantidad va en g/ml.
 */
export function validarEdicionLote(cantidad: number, esPerecedero: boolean, fecha: string | null): string | null {
  if (!Number.isFinite(cantidad) || cantidad <= 0) return 'Ingresa una cantidad mayor a 0.';
  if (cantidad > 1_000_000) return 'La cantidad es demasiado grande.';
  if (esPerecedero && !/^\d{4}-\d{2}-\d{2}$/.test(fecha ?? '')) return 'Elige la fecha de caducidad.';
  return null;
}
