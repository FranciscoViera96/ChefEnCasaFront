import { aFechaLocal, diasEntre, parsearFechaLocal, sumarDias, aFechaHoraLocal } from './fechas';

describe('fechas', () => {
  it('aFechaLocal usa la fecha local, no la UTC', () => {
    expect(aFechaLocal(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(aFechaLocal(new Date(2026, 10, 9))).toBe('2026-11-09');
  });

  describe('parsearFechaLocal', () => {
    it('toma el día tal cual cuando la API no envía zona horaria', () => {
      const fecha = parsearFechaLocal('2026-12-07T00:00:00')!;
      expect([fecha.getFullYear(), fecha.getMonth(), fecha.getDate()]).toEqual([2026, 11, 7]);
      expect(parsearFechaLocal('2026-12-07')!.getDate()).toBe(7);
    });

    it('respeta la zona horaria cuando viene en el texto', () => {
      const conZona = '2026-12-07T12:00:00Z';
      expect(parsearFechaLocal(conZona)!.getDate()).toBe(new Date(conZona).getDate());
    });

    it('devuelve null con valores vacíos o inválidos', () => {
      expect(parsearFechaLocal(null)).toBeNull();
      expect(parsearFechaLocal('')).toBeNull();
      expect(parsearFechaLocal('no es fecha')).toBeNull();
    });
  });

  it('diasEntre cuenta días de calendario', () => {
    expect(diasEntre(new Date(2026, 0, 1, 23, 0), new Date(2026, 0, 2, 1, 0))).toBe(1);
    expect(diasEntre(new Date(2026, 0, 10), new Date(2026, 0, 3))).toBe(-7);
    // Cruza un cambio de horario sin desfasarse
    expect(diasEntre(new Date(2026, 3, 1), new Date(2026, 4, 1))).toBe(30);
  });

  it('sumarDias no modifica la fecha original', () => {
    const original = new Date(2026, 0, 31);
    expect(aFechaLocal(sumarDias(original, 1))).toBe('2026-02-01');
    expect(original.getDate()).toBe(31);
  });
});

describe('aFechaHoraLocal', () => {
  it('formatea la hora local sin zona', () => {
    expect(aFechaHoraLocal(new Date(2026, 11, 4, 23, 5, 9))).toBe('2026-12-04T23:05:09');
  });
});
