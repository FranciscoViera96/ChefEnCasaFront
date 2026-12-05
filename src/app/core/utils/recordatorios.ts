import { ItemAlmacen } from '../models';
import { diasEntre, parsearFechaLocal, sumarDias } from './fechas';

/**
 * Recordatorios locales de vencimiento (sin servidor): se calculan con la despensa
 * y el teléfono los muestra aunque la app esté cerrada.
 */
export interface Recordatorio {
  /** Estable por día y tipo: reprogramar no duplica avisos. */
  id: number;
  titulo: string;
  cuerpo: string;
  fecha: Date;
}

export type LoteParaRecordatorio = Pick<ItemAlmacen, 'nombreIngrediente' | 'esPerecedero' | 'fechaCaducidad' | 'cantidadEnGramosOMl'>;

/** Hora del aviso (9:00, hora local). */
export const HORA_RECORDATORIO = 9;
/** Solo se programan vencimientos de los próximos días (iOS admite 64 avisos pendientes). */
export const DIAS_HORIZONTE = 30;
export const MAX_RECORDATORIOS = 60;
const NOMBRES_VISIBLES = 3;

type Momento = 'manana' | 'hoy';

/**
 * Dos avisos por día de vencimiento: la víspera ("Tu yogur vence mañana") y el mismo día
 * ("… vence hoy"). Si vencen varios productos el mismo día van en un solo aviso.
 * No se programan avisos en el pasado ni de lotes vencidos o sin fecha.
 */
export function planificarRecordatorios(lotes: readonly LoteParaRecordatorio[], ahora: Date = new Date()): Recordatorio[] {
  const porDia = new Map<string, { fecha: Date; nombres: string[] }>();

  for (const lote of lotes) {
    if (!lote.esPerecedero || lote.cantidadEnGramosOMl <= 0) continue;
    const vence = parsearFechaLocal(lote.fechaCaducidad);
    if (!vence) continue;
    const dias = diasEntre(ahora, vence);
    if (dias < 0 || dias > DIAS_HORIZONTE) continue;

    const clave = vence.toDateString();
    const grupo = porDia.get(clave) ?? { fecha: vence, nombres: [] };
    const nombre = lote.nombreIngrediente.trim().toLocaleLowerCase('es-CL');
    if (nombre && !grupo.nombres.includes(nombre)) grupo.nombres.push(nombre);
    porDia.set(clave, grupo);
  }

  const recordatorios: Recordatorio[] = [];
  for (const { fecha, nombres } of porDia.values()) {
    if (nombres.length === 0) continue;
    for (const momento of ['manana', 'hoy'] as const) {
      const dia = momento === 'manana' ? sumarDias(fecha, -1) : fecha;
      const cuando = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), HORA_RECORDATORIO, 0, 0);
      if (cuando.getTime() <= ahora.getTime()) continue;
      recordatorios.push({ id: idRecordatorio(fecha, momento), ...textos(nombres, momento), fecha: cuando });
    }
  }

  return recordatorios.sort((a, b) => a.fecha.getTime() - b.fecha.getTime()).slice(0, MAX_RECORDATORIOS);
}

/** AAAAMMDD·10 + 1 (víspera) o 2 (el día): cabe en un entero de 32 bits. */
function idRecordatorio(vence: Date, momento: Momento): number {
  const aammdd = vence.getFullYear() * 10000 + (vence.getMonth() + 1) * 100 + vence.getDate();
  return aammdd * 10 + (momento === 'manana' ? 1 : 2);
}

function textos(nombres: string[], momento: Momento): Pick<Recordatorio, 'titulo' | 'cuerpo'> {
  const cuando = momento === 'manana' ? 'mañana' : 'hoy';
  if (nombres.length === 1) {
    return {
      titulo: `Tu ${nombres[0]} vence ${cuando}`,
      cuerpo: 'Úsalo en una receta antes de que se pierda.'
    };
  }
  return {
    titulo: `${momento === 'manana' ? 'Mañana' : 'Hoy'} vencen ${nombres.length} productos`,
    cuerpo: `${capitalizar(listaLegible(nombres))}. Mira qué puedes cocinar con ellos.`
  };
}

/** "a, b y c" o "a, b, c y 2 más". */
export function listaLegible(nombres: readonly string[], visibles = NOMBRES_VISIBLES): string {
  if (nombres.length <= visibles) {
    return nombres.length === 1 ? nombres[0] : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`;
  }
  return `${nombres.slice(0, visibles).join(', ')} y ${nombres.length - visibles} más`;
}

function capitalizar(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase('es-CL') + texto.slice(1);
}
