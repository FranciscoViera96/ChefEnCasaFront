import { Consumo } from '../models';
import {
  agruparPorTipo,
  etiquetaPunto,
  fechaLocalParaComida,
  nombreConsumo,
  opcionesPorciones,
  promedioConRegistros,
  rangoHistorial,
  resumirCalorias,
  tipoComidaSugerido
} from './diario';

const consumo = (id: number, tipoComida: Consumo['tipoComida'], calorias: number): Consumo => ({
  consumoId: id,
  tipoComida,
  recetaId: null,
  tituloReceta: null,
  imagenUrlReceta: null,
  descripcionManual: `c${id}`,
  calorias,
  proteinas: 0,
  carbohidratos: 0,
  grasas: 0,
  fechaConsumo: '2026-12-05T12:00:00'
});

describe('diario', () => {
  it('sugiere el tipo de comida según la hora', () => {
    const a = (h: number, m = 0) => tipoComidaSugerido(new Date(2026, 11, 5, h, m));
    expect([a(8), a(13), a(17, 30), a(21), a(23, 45), a(2)]).toEqual(['Desayuno', 'Almuerzo', 'Once', 'Cena', 'Snack', 'Snack']);
  });

  it('resume las calorías frente a la meta y el máximo', () => {
    expect(resumirCalorias(0, 1800, 2300)).toMatchObject({ estado: 'sin-registros', texto: 'Meta de hoy: 1800 kcal' });
    expect(resumirCalorias(900, 1800, 2300)).toMatchObject({ estado: 'bajo-meta', porcentajeMeta: 50, texto: 'Te quedan 900 kcal para tu meta' });
    expect(resumirCalorias(2000, 1800, 2300)).toMatchObject({ estado: 'sobre-meta', porcentajeMeta: 100, marcaMeta: 78 });
    expect(resumirCalorias(2875, 1800, 2300)).toMatchObject({ estado: 'sobre-maximo', texto: '575 kcal sobre tu máximo', relleno: 100, marcaMeta: 63 });
    // Mantener peso: meta y máximo coinciden.
    expect(resumirCalorias(2100, 2000, 2000).estado).toBe('sobre-maximo');
  });

  it('agrupa por tipo en el orden del día', () => {
    const grupos = agruparPorTipo([consumo(1, 'Cena', 500), consumo(2, 'Desayuno', 300), consumo(3, 'Cena', 100)]);
    expect(grupos.map((g) => [g.tipo, g.calorias, g.consumos.length])).toEqual([
      ['Desayuno', 300, 1],
      ['Cena', 600, 2]
    ]);
  });

  it('nombra la comida', () => {
    expect(nombreConsumo({ tituloReceta: 'Tortilla', descripcionManual: null })).toBe('Tortilla');
    expect(nombreConsumo({ tituloReceta: 'Tortilla', descripcionManual: '1.5 porciones' })).toBe('Tortilla · 1,5 porciones');
    expect(nombreConsumo({ tituloReceta: null, descripcionManual: 'Plátano' })).toBe('Plátano');
  });

  it('calcula los rangos del historial', () => {
    const hoy = new Date(2026, 11, 5, 10);
    expect(rangoHistorial('semana', hoy)).toEqual({ desde: '2026-11-29', hasta: '2026-12-05', agrupacion: 'dia' });
    expect(rangoHistorial('mes', hoy)).toEqual({ desde: '2026-11-06', hasta: '2026-12-05', agrupacion: 'dia' });
    expect(rangoHistorial('anio', hoy)).toEqual({ desde: '2026-01-01', hasta: '2026-12-05', agrupacion: 'mes' });
  });

  it('etiqueta los puntos', () => {
    expect(etiquetaPunto('2026-12-05', 'mes')).toBe('5');
    expect(etiquetaPunto('2026-12-05', 'semana')).toBe('sáb');
    expect(etiquetaPunto('2026-12-01', 'anio')).toBe('dic');
  });

  it('promedia solo los días con registros', () => {
    expect(promedioConRegistros([])).toBe(0);
    expect(promedioConRegistros([{ promedioDiario: 2000, diasRegistrados: 1 }, { promedioDiario: 0, diasRegistrados: 0 }, { promedioDiario: 1000, diasRegistrados: 3 }])).toBe(1250);
  });

  it('elige la hora con que se registra la comida', () => {
    const ahora = new Date(2026, 11, 5, 14, 7, 3);
    expect(fechaLocalParaComida('2026-12-05', 'Cena', ahora)).toBe('2026-12-05T14:07:03');
    expect(fechaLocalParaComida('2026-12-03', 'Once', ahora)).toBe('2026-12-03T17:30:00');
  });

  describe('opcionesPorciones', () => {
    const etiquetas = (o: { etiqueta: string }[]) => o.map((x) => x.etiqueta);

    it('receta de 4: 0, 1, 2, 3 y Todo', () => {
      const opciones = opcionesPorciones(4);
      expect(etiquetas(opciones)).toEqual(['0', '1', '2', '3', 'Todo (4)']);
      expect(opciones.at(-1)?.porciones).toBe(4);
    });

    it('receta de 1: 0 y Todo', () => {
      expect(etiquetas(opcionesPorciones(1))).toEqual(['0', 'Todo (1)']);
    });

    it('recetas grandes no muestran un botón por porción', () => {
      expect(etiquetas(opcionesPorciones(12))).toEqual(['0', '1', '2', '3', '4', '5', 'Todo (12)']);
      expect(opcionesPorciones(40).at(-1)?.porciones).toBe(20);
    });

    it('sin porciones conocidas ofrece 0 a 3 sin Todo', () => {
      for (const valor of [0, null, undefined, Number.NaN, -2]) {
        expect(etiquetas(opcionesPorciones(valor))).toEqual(['0', '1', '2', '3']);
      }
    });

    it('puede omitir el 0 (al anotar sin haber cocinado)', () => {
      expect(etiquetas(opcionesPorciones(4, false))).toEqual(['1', '2', '3', 'Todo (4)']);
    });
  });
});
