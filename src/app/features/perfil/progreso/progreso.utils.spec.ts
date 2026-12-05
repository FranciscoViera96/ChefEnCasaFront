import { HistorialCalorias } from '../../../core/models';
import { diasEnMeta, dominioDeRango, marcasDeRango, puntosCalorias, puntosPeso } from './progreso.utils';

const punto = (inicio: string, total: number, dias: number) => ({
  inicio,
  caloriasTotales: total,
  diasRegistrados: dias,
  promedioDiario: dias ? Math.round(total / dias) : 0,
  promedioProteinas: 0,
  promedioCarbohidratos: 0,
  promedioGrasas: 0
});

describe('progreso.utils', () => {
  const porDia: HistorialCalorias = {
    agrupacion: 'dia',
    metaCalorias: 1800,
    caloriasMantencion: 2300,
    puntos: [punto('2026-12-03', 1700, 1), punto('2026-12-04', 0, 0), punto('2026-12-05', 2100, 1)]
  };

  it('arma las columnas por día con huecos para los días sin registros', () => {
    const puntos = puntosCalorias(porDia, 'semana');
    expect(puntos.map((p) => p.valor)).toEqual([1700, null, 2100]);
    expect(puntos[2].etiqueta).toBe('sáb');
    expect(puntos[2].titulo).toBe('Sáb, 5 dic');
  });

  it('por mes usa el promedio diario', () => {
    const puntos = puntosCalorias(
      { ...porDia, agrupacion: 'mes', puntos: [punto('2026-11-01', 6000, 3), punto('2026-12-01', 0, 0)] },
      'anio'
    );
    expect(puntos[0]).toMatchObject({ etiqueta: 'nov', titulo: 'Noviembre de 2026', valor: 2000, detalle: 'Promedio de 3 día(s) registrados' });
    expect(puntos[1].valor).toBeNull();
  });

  it('cuenta los días dentro de la meta', () => {
    expect(diasEnMeta(porDia)).toEqual({ enMeta: 1, registrados: 2 });
  });

  it('ubica el peso en el tiempo', () => {
    const [p] = puntosPeso([{ historialPesoId: 1, peso: 68.5, fechaRegistro: '2026-12-05T08:00:00' }]);
    expect(p.x).toBe(new Date(2026, 11, 5, 8).getTime());
    expect(p.valor).toBe(68.5);
  });

  it('calcula el dominio y las marcas del eje', () => {
    const rango = { desde: '2026-11-29', hasta: '2026-12-05', agrupacion: 'dia' as const };
    const [d0, d1] = dominioDeRango(rango);
    expect(d0).toBe(new Date(2026, 10, 29).getTime());
    expect(d1).toBe(new Date(2026, 11, 6).getTime() - 1);
    expect(marcasDeRango(rango, 'semana').map((m) => m.texto)).toEqual(['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']);
    expect(marcasDeRango({ desde: '2026-01-01', hasta: '2026-12-05', agrupacion: 'mes' }, 'anio').map((m) => m.texto)).toEqual([
      'ene', 'mar', 'may', 'jul', 'sept', 'nov'
    ]);
  });
});
