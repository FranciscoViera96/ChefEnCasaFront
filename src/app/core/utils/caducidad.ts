import { EstadoMadurez, Ingrediente } from '../models';

const CATEGORIA_FRUTAS_VERDURAS = 'frutas y verduras';
const DIAS_VIDA_UTIL_POR_DEFECTO = 7;
const MS_POR_DIA = 1000 * 60 * 60 * 24;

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
 * Fecha de caducidad estimada a partir de la vida útil del ingrediente.
 * En frutas y verduras se ajusta según la madurez.
 */
export function calcularFechaCaducidad(
  ingrediente: Pick<Ingrediente, 'categoria' | 'diasVidaUtilEstimada'>,
  madurez: EstadoMadurez = 'normal',
  desde: Date = new Date()
): Date {
  const diasBase = ingrediente.diasVidaUtilEstimada || DIAS_VIDA_UTIL_POR_DEFECTO;
  const dias = esFrutaOVerdura(ingrediente)
    ? Math.max(1, Math.round(diasBase * FACTOR_MADUREZ[madurez]))
    : diasBase;

  const fecha = new Date(desde);
  fecha.setDate(fecha.getDate() + dias);
  return fecha;
}

/** Días que faltan para la fecha dada (negativo = vencido). null si no hay fecha. */
export function diasRestantes(fechaIso: string | null, ahora: Date = new Date()): number | null {
  if (!fechaIso) return null;
  const ms = new Date(fechaIso).getTime() - ahora.getTime();
  return Math.ceil(ms / MS_POR_DIA);
}
