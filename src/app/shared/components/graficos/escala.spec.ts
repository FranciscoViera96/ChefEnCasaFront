import { escalaAgradable, formatearNumero, pasoAgradable, proyectar, trazoBarra } from './escala';

describe('escala de gráficos', () => {
  it('elige pasos redondos', () => {
    expect(pasoAgradable(2300, 4)).toBe(1000);
    expect(pasoAgradable(900, 4)).toBe(250);
    expect(pasoAgradable(3, 4)).toBe(1);
  });

  it('arma una escala desde cero que contiene el máximo', () => {
    expect(escalaAgradable(0, 2480)).toEqual({ min: 0, max: 3000, ticks: [0, 1000, 2000, 3000] });
    expect(escalaAgradable(0, 0).max).toBeGreaterThan(0);
  });

  it('arma una escala sin cero para el peso', () => {
    const e = escalaAgradable(67.6, 70.2, 4, false);
    expect(e.min).toBeLessThanOrEqual(67.6);
    expect(e.max).toBeGreaterThanOrEqual(70.2);
    expect(e.ticks[0]).toBe(e.min);
    expect(escalaAgradable(70, 70, 4, false)).toMatchObject({ min: 69, max: 71 });
  });

  it('proyecta valores', () => {
    expect(proyectar(50, 0, 100, 200, 0)).toBe(100);
    expect(proyectar(5, 5, 5, 0, 10)).toBe(5);
  });

  it('redondea solo la punta de la barra', () => {
    expect(trazoBarra(10, 20, 8, 100)).toBe('M10,100V24Q10,20 14,20H14Q18,20 18,24V100Z');
    expect(trazoBarra(0, 100, 8, 100)).toBe('');
  });

  it('formatea en es-CL', () => {
    expect(formatearNumero(1800)).toBe('1.800');
    expect(formatearNumero(68.55, 1)).toBe('68,6');
  });
});
