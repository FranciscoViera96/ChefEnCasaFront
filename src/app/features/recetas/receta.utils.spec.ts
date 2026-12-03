import { dificultadReceta, etiquetaDieta } from './receta.utils';

describe('receta.utils', () => {
  it('etiquetaDieta prioriza vegano > vegetariano > sin gluten', () => {
    expect(etiquetaDieta({ esVegano: true, esVegetariano: true })).toBe('100% Vegano');
    expect(etiquetaDieta({ esVegetariano: true, esSinGluten: true })).toBe('Vegetariano');
    expect(etiquetaDieta({ esSinGluten: true })).toBe('Sin Gluten');
    expect(etiquetaDieta({})).toBe('Receta Tradicional');
  });

  it('dificultadReceta depende del tiempo', () => {
    expect(dificultadReceta(60)).toBe('Fácil');
    expect(dificultadReceta(61)).toBe('Media');
  });
});
