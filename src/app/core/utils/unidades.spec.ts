import { unidadParaApi } from './unidades';

describe('unidadParaApi', () => {
  it('traduce los plurales que el conversor de la API no reconoce', () => {
    expect(unidadParaApi('Unidades')).toBe('unidad');
    expect(unidadParaApi('Manojos')).toBe('manojo');
    expect(unidadParaApi('Porciones')).toBe('porción');
    expect(unidadParaApi('Pizcas')).toBe('pizca');
  });

  it('deja intactas las unidades que la API ya entiende', () => {
    for (const unidad of ['Gramos', 'Kilos', 'Mililitros', 'Litros', 'Cucharadas', 'Cucharaditas', 'Tazas', 'Dientes']) {
      expect(unidadParaApi(unidad)).toBe(unidad);
    }
  });
});
