import { formatearCantidad, unidadParaApi } from './unidades';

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

describe('formatearCantidad', () => {
  it('muestra gramos, kilos o "a gusto"', () => {
    expect(formatearCantidad(0)).toBe('a gusto');
    expect(formatearCantidad(20)).toBe('20 g');
    expect(formatearCantidad(150.4)).toBe('150 g');
    expect(formatearCantidad(1000)).toBe('1 kg');
    expect(formatearCantidad(1250)).toBe('1,3 kg');
  });
});
