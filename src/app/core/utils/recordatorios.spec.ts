import { aFechaLocal, sumarDias } from './fechas';
import { LoteParaRecordatorio, MAX_RECORDATORIOS, listaLegible, planificarRecordatorios } from './recordatorios';

const lote = (nombre: string, fechaCaducidad: string | null, extra: Partial<LoteParaRecordatorio> = {}): LoteParaRecordatorio => ({
  nombreIngrediente: nombre,
  fechaCaducidad,
  esPerecedero: true,
  cantidadEnGramosOMl: 100,
  ...extra
});

// Viernes 5 de diciembre de 2026, 8:00 local.
const AHORA = new Date(2026, 11, 5, 8, 0, 0);
const resumen = (r: ReturnType<typeof planificarRecordatorios>) =>
  r.map((x) => `${x.fecha.getDate()}/${x.fecha.getMonth() + 1} ${x.fecha.getHours()}h · ${x.titulo}`);

describe('planificarRecordatorios', () => {
  it('avisa la víspera y el mismo día a las 9:00', () => {
    const r = planificarRecordatorios([lote('Yogur', '2026-12-07T00:00:00')], AHORA);
    expect(resumen(r)).toEqual(['6/12 9h · Tu yogur vence mañana', '7/12 9h · Tu yogur vence hoy']);
    expect(r[0].cuerpo).toBe('Úsalo en una receta antes de que se pierda.');
    expect(r.map((x) => x.id)).toEqual([202612071, 202612072]);
  });

  it('agrupa los productos que vencen el mismo día en un aviso', () => {
    const r = planificarRecordatorios(
      [lote('Leche', '2026-12-08'), lote('Queso', '2026-12-08'), lote('leche', '2026-12-08'), lote('Pan', '2026-12-08')],
      AHORA
    );
    expect(r).toHaveLength(2);
    expect(r[0].titulo).toBe('Mañana vencen 3 productos');
    expect(r[0].cuerpo).toBe('Leche, queso y pan. Mira qué puedes cocinar con ellos.');
    expect(r[1].titulo).toBe('Hoy vencen 3 productos');
  });

  it('no programa avisos que ya pasaron', () => {
    // Vence hoy: el aviso de hoy 9:00 sigue en el futuro (son las 8:00), el de ayer no.
    expect(resumen(planificarRecordatorios([lote('Yogur', '2026-12-05')], AHORA))).toEqual(['5/12 9h · Tu yogur vence hoy']);
    const tarde = new Date(2026, 11, 5, 10, 0, 0);
    expect(planificarRecordatorios([lote('Yogur', '2026-12-05')], tarde)).toEqual([]);
    // Vence mañana: el aviso de víspera (hoy 9:00) ya pasó a las 10:00, queda el de mañana.
    expect(resumen(planificarRecordatorios([lote('Yogur', '2026-12-06')], tarde))).toEqual(['6/12 9h · Tu yogur vence hoy']);
  });

  it('ignora lotes vencidos, sin fecha, no perecederos, vacíos o muy lejanos', () => {
    const r = planificarRecordatorios(
      [
        lote('Vencido', '2026-12-01'),
        lote('Sin fecha', null),
        lote('Arroz', '2026-12-07', { esPerecedero: false }),
        lote('Agotado', '2026-12-07', { cantidadEnGramosOMl: 0 }),
        lote('Lejano', '2027-02-01')
      ],
      AHORA
    );
    expect(r).toEqual([]);
  });

  it('respeta el máximo de avisos pendientes', () => {
    // 31 días seguidos con vencimientos = 61 avisos posibles.
    const muchos = Array.from({ length: 31 }, (_, i) => lote(`p${i}`, aFechaLocal(sumarDias(AHORA, i))));
    expect(planificarRecordatorios(muchos, AHORA).length).toBe(MAX_RECORDATORIOS);
  });
});

describe('listaLegible', () => {
  it('une con comas e "y", y resume los que sobran', () => {
    expect(listaLegible(['a'])).toBe('a');
    expect(listaLegible(['a', 'b'])).toBe('a y b');
    expect(listaLegible(['a', 'b', 'c'])).toBe('a, b y c');
    expect(listaLegible(['a', 'b', 'c', 'd', 'e'])).toBe('a, b, c y 2 más');
  });
});
