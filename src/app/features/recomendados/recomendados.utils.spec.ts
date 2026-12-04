import { combinarFaltantes, colorCobertura, textoFaltantes } from './recomendados.utils';

describe('recomendados.utils', () => {
  it('combina faltantes repetidos sumando la cantidad', () => {
    const resultado = combinarFaltantes([
      { faltantes: [{ ingredienteId: 1, nombre: 'cilantro', cantidadFaltanteGramos: 20 }] },
      {
        faltantes: [
          { ingredienteId: 1, nombre: 'cilantro', cantidadFaltanteGramos: 10 },
          { ingredienteId: 2, nombre: 'huevo', cantidadFaltanteGramos: 50 }
        ]
      }
    ]);
    expect(resultado).toEqual([
      { ingredienteId: 1, nombre: 'cilantro', cantidadFaltanteGramos: 30 },
      { ingredienteId: 2, nombre: 'huevo', cantidadFaltanteGramos: 50 }
    ]);
  });

  it('no modifica los faltantes originales', () => {
    const original = { ingredienteId: 1, nombre: 'sal', cantidadFaltanteGramos: 5 };
    combinarFaltantes([{ faltantes: [original] }, { faltantes: [{ ...original }] }]);
    expect(original.cantidadFaltanteGramos).toBe(5);
  });

  it('resume los faltantes', () => {
    expect(textoFaltantes([])).toBe('');
    expect(textoFaltantes([{ ingredienteId: 1, nombre: 'cilantro', cantidadFaltanteGramos: 20 }])).toBe(
      'Te falta: cilantro (20 g)'
    );
    const muchos = [1, 2, 3, 4, 5].map((i) => ({ ingredienteId: i, nombre: `i${i}`, cantidadFaltanteGramos: 0 }));
    expect(textoFaltantes(muchos)).toBe('Te falta: i1 (a gusto), i2 (a gusto), i3 (a gusto) y 2 más');
  });

  it('elige el color de la cobertura', () => {
    expect(colorCobertura(100)).toBe('success');
    expect(colorCobertura(80)).toBe('warning');
    expect(colorCobertura(55)).toBe('warning');
  });
});
