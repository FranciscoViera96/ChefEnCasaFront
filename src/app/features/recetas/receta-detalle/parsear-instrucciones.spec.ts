import { parsearInstrucciones } from './parsear-instrucciones';

describe('parsearInstrucciones', () => {
  it('devuelve una lista vacía sin texto', () => {
    expect(parsearInstrucciones(undefined)).toEqual([]);
    expect(parsearInstrucciones('   ')).toEqual([]);
  });

  it('separa por saltos de línea', () => {
    expect(parsearInstrucciones('Batir huevos.\r\n\nFreír.')).toEqual(['Batir huevos.', 'Freír.']);
  });

  it('si viene en una línea, separa por puntos sin romper decimales', () => {
    expect(parsearInstrucciones('Agregar 1.5 tazas de harina. Mezclar bien. Hornear.')).toEqual([
      'Agregar 1.5 tazas de harina',
      'Mezclar bien',
      'Hornear'
    ]);
  });
});
