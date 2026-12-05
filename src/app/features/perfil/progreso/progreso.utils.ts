import { HistorialCalorias, RegistroPeso } from '../../../core/models';
import { PeriodoHistorial, RangoHistorial, etiquetaPunto } from '../../../core/utils/diario';
import { aFechaLocal, parsearFechaLocal, sumarDias } from '../../../core/utils/fechas';
import { MarcaEje, PuntoBarra, PuntoLinea } from '../../../shared/components/graficos';

const capitalizar = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Columnas de calorías: por día el total; por mes el promedio diario (de los días con registros). */
export function puntosCalorias(historial: HistorialCalorias, periodo: PeriodoHistorial): PuntoBarra[] {
  return historial.puntos.map((p) => {
    const fecha = parsearFechaLocal(p.inicio);
    const porMes = historial.agrupacion === 'mes';
    const titulo = fecha
      ? capitalizar(
          porMes
            ? fecha.toLocaleDateString('es-CL', { month: 'long', year: 'numeric' })
            : fecha.toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '')
        )
      : p.inicio;
    return {
      etiqueta: etiquetaPunto(p.inicio, periodo),
      titulo,
      valor: p.diasRegistrados > 0 ? (porMes ? p.promedioDiario : p.caloriasTotales) : null,
      detalle: porMes && p.diasRegistrados > 0 ? `Promedio de ${p.diasRegistrados} día(s) registrados` : undefined
    };
  });
}

/** Días con registro en que no se superó la meta (solo tiene sentido agrupando por día). */
export function diasEnMeta(historial: HistorialCalorias): { enMeta: number; registrados: number } {
  const registrados = historial.puntos.filter((p) => p.diasRegistrados > 0);
  return {
    enMeta: registrados.filter((p) => p.caloriasTotales <= historial.metaCalorias).length,
    registrados: registrados.length
  };
}

/** Fecha local de un valor de la API (sin zona = hora local). */
function fechaHora(valor: string): Date {
  return new Date(valor.replace(' ', 'T'));
}

export function puntosPeso(registros: RegistroPeso[]): PuntoLinea[] {
  return registros.map((r) => {
    const fecha = fechaHora(r.fechaRegistro);
    return {
      x: fecha.getTime(),
      valor: r.peso,
      titulo: fecha.toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '')
    };
  });
}

/** Dominio del eje X en milisegundos: desde el inicio del primer día hasta el final del último. */
export function dominioDeRango(rango: RangoHistorial): [number, number] {
  const desde = parsearFechaLocal(rango.desde) ?? new Date();
  const hasta = parsearFechaLocal(rango.hasta) ?? new Date();
  return [desde.getTime(), sumarDias(hasta, 1).getTime() - 1];
}

/** Marcas del eje X del peso: cada día (semana), cada semana (mes) o cada dos meses (año). */
export function marcasDeRango(rango: RangoHistorial, periodo: PeriodoHistorial): MarcaEje[] {
  const desde = parsearFechaLocal(rango.desde);
  const hasta = parsearFechaLocal(rango.hasta);
  if (!desde || !hasta) return [];

  const marcas: MarcaEje[] = [];
  if (periodo === 'anio') {
    for (let mes = new Date(desde); mes <= hasta; mes = new Date(mes.getFullYear(), mes.getMonth() + 2, 1)) {
      marcas.push({ x: mes.getTime(), texto: mes.toLocaleDateString('es-CL', { month: 'short' }).replace('.', '') });
    }
    return marcas;
  }
  const paso = periodo === 'semana' ? 1 : 7;
  for (let dia = new Date(desde); dia <= hasta; dia = sumarDias(dia, paso)) {
    const centro = dia.getTime() + 12 * 3600 * 1000; // mediodía: centra la etiqueta en el día
    const texto = periodo === 'semana' ? etiquetaPunto(aFechaLocal(dia), 'semana') : `${dia.getDate()}/${dia.getMonth() + 1}`;
    marcas.push({ x: centro, texto });
  }
  return marcas;
}

