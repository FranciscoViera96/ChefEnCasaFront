import { AgrupacionHistorial, Consumo, TipoComida } from '../models';
import { aFechaHoraLocal, aFechaLocal, parsearFechaLocal, sumarDias } from './fechas';

/** Tipos de comida en el orden del día (la API acepta los mismos). */
export const TIPOS_COMIDA: readonly TipoComida[] = ['Desayuno', 'Almuerzo', 'Once', 'Cena', 'Snack'];

/** Tipo de comida probable según la hora (se puede cambiar). */
export function tipoComidaSugerido(fecha: Date = new Date()): TipoComida {
  const hora = fecha.getHours() + fecha.getMinutes() / 60;
  if (hora < 5) return 'Snack';
  if (hora < 11) return 'Desayuno';
  if (hora < 16) return 'Almuerzo';
  if (hora < 20) return 'Once';
  if (hora < 23.5) return 'Cena';
  return 'Snack';
}

/** Hora típica de cada comida, para registrar en un día pasado. */
const HORA_TIPICA: Record<TipoComida, [number, number]> = {
  Desayuno: [8, 0],
  Almuerzo: [13, 30],
  Once: [17, 30],
  Cena: [21, 0],
  Snack: [16, 0]
};

/**
 * Fecha y hora local con que se registra una comida del día `dia` (`YYYY-MM-DD`):
 * si es hoy, la hora actual; si es otro día, la hora típica del tipo de comida.
 */
export function fechaLocalParaComida(dia: string, tipo: TipoComida, ahora: Date = new Date()): string {
  if (dia === aFechaLocal(ahora)) return aFechaHoraLocal(ahora);
  const fecha = parsearFechaLocal(dia) ?? ahora;
  const [h, m] = HORA_TIPICA[tipo];
  return aFechaHoraLocal(new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate(), h, m));
}

export type EstadoCalorias = 'sin-registros' | 'bajo-meta' | 'sobre-meta' | 'sobre-maximo';

export interface ResumenCalorias {
  estado: EstadoCalorias;
  /** Texto corto para mostrar bajo el total. */
  texto: string;
  /** 0 a 100: avance hacia la meta (tope 100). */
  porcentajeMeta: number;
  /** Posición (0 a 100) de la meta en una barra cuyo final es el máximo o lo consumido, lo que sea mayor. */
  marcaMeta: number;
  /** Avance de lo consumido en esa misma barra. */
  relleno: number;
}

/**
 * Compara lo consumido con la meta (según el objetivo) y el máximo (mantención).
 * Entre la meta y el máximo no es "malo": solo deja de ayudar al objetivo.
 */
export function resumirCalorias(total: number, meta: number, maximo: number): ResumenCalorias {
  const tope = Math.max(maximo, meta, total, 1);
  const base = {
    porcentajeMeta: meta > 0 ? Math.min(100, Math.round((total / meta) * 100)) : 0,
    marcaMeta: Math.round((meta / tope) * 100),
    relleno: Math.round((total / tope) * 100)
  };

  if (total <= 0) return { ...base, estado: 'sin-registros', texto: `Meta de hoy: ${meta} kcal` };
  if (total <= meta) return { ...base, estado: 'bajo-meta', texto: `Te quedan ${meta - total} kcal para tu meta` };
  if (total <= maximo) return { ...base, estado: 'sobre-meta', texto: `${total - meta} kcal sobre tu meta, bajo tu máximo` };
  return { ...base, estado: 'sobre-maximo', texto: `${total - maximo} kcal sobre tu máximo` };
}

export interface GrupoComidas {
  tipo: TipoComida;
  calorias: number;
  consumos: Consumo[];
}

/** Agrupa las comidas del día por tipo, en el orden del día. Omite los tipos sin comidas. */
export function agruparPorTipo(consumos: Consumo[]): GrupoComidas[] {
  return TIPOS_COMIDA.map((tipo) => {
    const delTipo = consumos.filter((c) => c.tipoComida === tipo);
    return { tipo, consumos: delTipo, calorias: delTipo.reduce((suma, c) => suma + c.calorias, 0) };
  }).filter((g) => g.consumos.length > 0);
}

/** "Tortilla", "Tortilla · 1,5 porciones" o la descripción manual. */
export function nombreConsumo(consumo: Pick<Consumo, 'tituloReceta' | 'descripcionManual'>): string {
  if (consumo.tituloReceta) {
    const detalle = consumo.descripcionManual?.replace('.', ',');
    return detalle ? `${consumo.tituloReceta} · ${detalle}` : consumo.tituloReceta;
  }
  return consumo.descripcionManual || 'Comida';
}

export type PeriodoHistorial = 'semana' | 'mes' | 'anio';

export interface RangoHistorial {
  desde: string;
  hasta: string;
  agrupacion: AgrupacionHistorial;
}

/** Semana y mes: los últimos 7 o 30 días, por día. Año: los últimos 12 meses (con el actual), por mes. */
export function rangoHistorial(periodo: PeriodoHistorial, hoy: Date = new Date()): RangoHistorial {
  const hasta = aFechaLocal(hoy);
  if (periodo === 'semana') return { desde: aFechaLocal(sumarDias(hoy, -6)), hasta, agrupacion: 'dia' };
  if (periodo === 'mes') return { desde: aFechaLocal(sumarDias(hoy, -29)), hasta, agrupacion: 'dia' };
  return { desde: aFechaLocal(new Date(hoy.getFullYear(), hoy.getMonth() - 11, 1)), hasta, agrupacion: 'mes' };
}

/** Etiqueta del eje X: "lun" (semana), "4" (mes) o "dic" (año). */
export function etiquetaPunto(inicio: string, periodo: PeriodoHistorial): string {
  const fecha = parsearFechaLocal(inicio);
  if (!fecha) return '';
  if (periodo === 'semana') return fecha.toLocaleDateString('es-CL', { weekday: 'short' }).replace('.', '');
  if (periodo === 'mes') return String(fecha.getDate());
  return fecha.toLocaleDateString('es-CL', { month: 'short' }).replace('.', '');
}

/** Promedio de los puntos con registros (0 si no hay ninguno). */
export function promedioConRegistros(puntos: { promedioDiario: number; diasRegistrados: number }[]): number {
  const dias = puntos.reduce((s, p) => s + p.diasRegistrados, 0);
  if (dias === 0) return 0;
  const total = puntos.reduce((s, p) => s + p.promedioDiario * p.diasRegistrados, 0);
  return Math.round(total / dias);
}

/** Una opción del selector "¿Cuántas porciones comiste?". */
export interface OpcionPorciones {
  porciones: number;
  etiqueta: string;
}

/** Máximo de botones numéricos antes de "Todo" (recetas de 12 porciones no muestran 12 botones). */
const MAX_BOTONES_PORCIONES = 5;
/** Lo mismo que acepta la API por registro. */
export const MAX_PORCIONES_REGISTRO = 20;

/**
 * Opciones para registrar cuánto se comió de una receta de `porcionesReceta` porciones:
 * 0 (cociné pero no comí), 1 … n−1 y "Todo". Ej.: 4 → 0, 1, 2, 3, Todo.
 * Si la receta no indica porciones, ofrece 0, 1, 2 y 3 sin "Todo".
 */
export function opcionesPorciones(porcionesReceta: number | null | undefined, incluirCero = true): OpcionPorciones[] {
  const cero: OpcionPorciones[] = incluirCero ? [{ porciones: 0, etiqueta: '0' }] : [];
  const numero = (n: number): OpcionPorciones => ({ porciones: n, etiqueta: String(n) });

  const total = Math.min(Math.round(Number(porcionesReceta)), MAX_PORCIONES_REGISTRO);
  if (!Number.isFinite(total) || total < 1) {
    return [...cero, numero(1), numero(2), numero(3)];
  }

  const parciales = Array.from({ length: Math.min(total - 1, MAX_BOTONES_PORCIONES) }, (_, i) => numero(i + 1));
  return [...cero, ...parciales, { porciones: total, etiqueta: `Todo (${total})` }];
}
