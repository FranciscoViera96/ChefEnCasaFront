import { calcularFechaCaducidad, diasRestantes, esFrutaOVerdura } from './caducidad';

describe('caducidad', () => {
  const desde = new Date(2026, 0, 10, 12, 0, 0);

  describe('esFrutaOVerdura', () => {
    it('reconoce la categoría sin importar mayúsculas', () => {
      expect(esFrutaOVerdura({ categoria: 'Frutas y Verduras' })).toBe(true);
      expect(esFrutaOVerdura({ categoria: 'FRUTAS Y VERDURAS' })).toBe(true);
    });

    it('devuelve false para otras categorías', () => {
      expect(esFrutaOVerdura({ categoria: 'Lácteos y Huevos' })).toBe(false);
    });
  });

  describe('calcularFechaCaducidad', () => {
    it('usa la vida útil del ingrediente', () => {
      const fecha = calcularFechaCaducidad({ categoria: 'Lácteos y Huevos', diasVidaUtilEstimada: 5 }, 'normal', desde);
      expect(fecha.getDate()).toBe(15);
    });

    it('usa 7 días si el ingrediente no trae vida útil', () => {
      const fecha = calcularFechaCaducidad({ categoria: 'Otros', diasVidaUtilEstimada: null }, 'normal', desde);
      expect(fecha.getDate()).toBe(17);
    });

    it('ajusta frutas y verduras según la madurez', () => {
      const tomate = { categoria: 'Frutas y Verduras', diasVidaUtilEstimada: 10 };
      expect(calcularFechaCaducidad(tomate, 'verde', desde).getDate()).toBe(25); // 15 días
      expect(calcularFechaCaducidad(tomate, 'normal', desde).getDate()).toBe(20); // 10 días
      expect(calcularFechaCaducidad(tomate, 'maduro', desde).getDate()).toBe(14); // 4 días
    });

    it('no aplica la madurez a otras categorías', () => {
      const leche = { categoria: 'Lácteos y Huevos', diasVidaUtilEstimada: 10 };
      expect(calcularFechaCaducidad(leche, 'maduro', desde).getDate()).toBe(20);
    });

    it('nunca deja menos de 1 día', () => {
      const fruta = { categoria: 'Frutas y Verduras', diasVidaUtilEstimada: 1 };
      expect(calcularFechaCaducidad(fruta, 'maduro', desde).getDate()).toBe(11);
    });
  });

  describe('diasRestantes', () => {
    it('devuelve null sin fecha', () => {
      expect(diasRestantes(null, desde)).toBeNull();
    });

    it('cuenta días futuros y pasados', () => {
      expect(diasRestantes(new Date(2026, 0, 13, 12).toISOString(), desde)).toBe(3);
      expect(diasRestantes(new Date(2026, 0, 8, 12).toISOString(), desde)).toBe(-2);
    });
  });
});
