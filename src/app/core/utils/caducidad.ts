import { EstadoMadurez, Ingrediente } from '../models';
import { aFechaLocal, diasEntre, parsearFechaLocal, sumarDias } from './fechas';

const CATEGORIA_FRUTAS_VERDURAS = 'frutas y verduras';
const DIAS_VIDA_UTIL_POR_DEFECTO = 7;

/** Hasta cuántos días de vida útil consideramos un ingrediente perecedero por defecto. */
export const UMBRAL_PERECEDERO_DIAS = 60;

/** Multiplicadores sobre la vida útil estimada según la madurez. */
const FACTOR_MADUREZ: Record<EstadoMadurez, number> = {
  verde: 1.5, // dura más
  normal: 1.0,
  maduro: 0.4 // dura menos
};

export function esFrutaOVerdura(ingrediente: Pick<Ingrediente, 'categoria'>): boolean {
  return (ingrediente.categoria ?? '').toLowerCase().includes(CATEGORIA_FRUTAS_VERDURAS);
}

/**
 * Sugerencia inicial de "perecedero": frutas y verduras, o ingredientes
 * con vida útil corta. El usuario puede cambiarla.
 */
export function esPerecederoPorDefecto(ingrediente: Pick<Ingrediente, 'categoria' | 'diasVidaUtilEstimada'>): boolean {
  if (esFrutaOVerdura(ingrediente)) return true;
  const dias = ingrediente.diasVidaUtilEstimada;
  return dias != null && dias > 0 && dias <= UMBRAL_PERECEDERO_DIAS;
}

/**
 * Fecha de caducidad estimada (`YYYY-MM-DD`, hora local) a partir de la vida útil.
 * En frutas y verduras se ajusta según la madurez.
 */
export function calcularFechaCaducidad(
  ingrediente: Pick<Ingrediente, 'categoria' | 'diasVidaUtilEstimada'>,
  madurez: EstadoMadurez = 'normal',
  desde: Date = new Date()
): string {
  const diasBase = ingrediente.diasVidaUtilEstimada || DIAS_VIDA_UTIL_POR_DEFECTO;
  const dias = esFrutaOVerdura(ingrediente)
    ? Math.max(1, Math.round(diasBase * FACTOR_MADUREZ[madurez]))
    : diasBase;

  return aFechaLocal(sumarDias(desde, dias));
}

/**
 * Días de calendario que faltan para la fecha (0 = vence hoy, negativo = vencido).
 * null si no hay fecha.
 */
export function diasRestantes(fecha: string | null, hoy: Date = new Date()): number | null {
  const vence = parsearFechaLocal(fecha);
  return vence ? diasEntre(hoy, vence) : null;
}
