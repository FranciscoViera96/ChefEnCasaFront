import { progresoNivel } from './perfil.utils';

describe('progresoNivel', () => {
  it('calcula el avance dentro del nivel', () => {
    expect(progresoNivel(100)).toBe(0); // recién subió de nivel
    expect(progresoNivel(70)).toBeCloseTo(0.3);
    expect(progresoNivel(1)).toBeCloseTo(0.99);
  });

  it('se mantiene entre 0 y 1', () => {
    expect(progresoNivel(150)).toBe(0);
    expect(progresoNivel(-5)).toBe(1);
  });
});
