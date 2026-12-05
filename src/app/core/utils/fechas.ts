/**
 * Utilidades para fechas "de calendario" (sin hora), como la caducidad.
 *
 * Se manejan como texto `YYYY-MM-DD` en hora local: así el día elegido
 * no se corre al convertir a UTC, y la API agrupa los lotes del mismo
 * día (compara la fecha exacta).
 */

const MS_POR_DIA = 1000 * 60 * 60 * 24;
const SOLO_FECHA = /^(\d{4})-(\d{2})-(\d{2})/;
const CON_ZONA = /(Z|[+-]\d{2}:?\d{2})$/;

/** Fecha local como `YYYY-MM-DD`. */
export function aFechaLocal(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

/** Fecha y hora local como `YYYY-MM-DDTHH:mm:ss` (sin zona): así la API agrupa por el día del usuario. */
export function aFechaHoraLocal(fecha: Date): string {
  const hora = [fecha.getHours(), fecha.getMinutes(), fecha.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
  return `${aFechaLocal(fecha)}T${hora}`;
}

/**
 * Convierte el valor de la API a una fecha local a medianoche.
 * - Si trae zona horaria (`Z` u offset) se respeta y se toma el día local.
 * - Si no la trae (lo normal en .NET con DateTime "Unspecified") se toma el día tal cual.
 */
export function parsearFechaLocal(valor: string | null | undefined): Date | null {
  if (!valor) return null;

  if (CON_ZONA.test(valor.trim())) {
    const conZona = new Date(valor);
    if (Number.isNaN(conZona.getTime())) return null;
    return new Date(conZona.getFullYear(), conZona.getMonth(), conZona.getDate());
  }

  const partes = SOLO_FECHA.exec(valor);
  if (!partes) return null;
  return new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]));
}

/** Días de calendario entre dos fechas locales (b - a). */
export function diasEntre(a: Date, b: Date): number {
  const inicio = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const fin = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((fin - inicio) / MS_POR_DIA);
}

/** Suma días a una fecha local sin modificar la original. */
export function sumarDias(fecha: Date, dias: number): Date {
  const resultado = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  resultado.setDate(resultado.getDate() + dias);
  return resultado;
}
