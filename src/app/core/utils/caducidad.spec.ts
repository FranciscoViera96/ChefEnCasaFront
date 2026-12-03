import { calcularFechaCaducidad, diasRestantes, esFrutaOVerdura, esPerecederoPorDefecto } from './caducidad';

describe('caducidad', () => {
  // 10 de enero de 2026, 23:30 hora local: en UTC-3 ya sería el 11.
  const desde = new Date(2026, 0, 10, 23, 30, 0);

  describe('esFrutaOVerdura', () => {
    it('reconoce la categoría sin importar mayúsculas', () => {
      expect(esFrutaOVerdura({ categoria: 'Frutas y Verduras' })).toBe(true);
      expect(esFrutaOVerdura({ categoria: 'FRUTAS Y VERDURAS' })).toBe(true);
      expect(esFrutaOVerdura({ categoria: 'Lácteos y Huevos' })).toBe(false);
    });
  });

  describe('esPerecederoPorDefecto', () => {
    it('frutas y verduras siempre son perecederas', () => {
      expect(esPerecederoPorDefecto({ categoria: 'Frutas y Verduras', diasVidaUtilEstimada: null })).toBe(true);
    });

    it('depende de la vida útil para el resto', () => {
      expect(esPerecederoPorDefecto({ categoria: 'Lácteos y Huevos', diasVidaUtilEstimada: 10 })).toBe(true);
      expect(esPerecederoPorDefecto({ categoria: 'Cereales y Pastas', diasVidaUtilEstimada: 365 })).toBe(false);
      expect(esPerecederoPorDefecto({ categoria: 'Otros', diasVidaUtilEstimada: null })).toBe(false);
    });
  });

  describe('calcularFechaCaducidad', () => {
    it('devuelve la fecha local YYYY-MM-DD (sin correrse por la zona horaria)', () => {
      expect(calcularFechaCaducidad({ categoria: 'Lácteos y Huevos', diasVidaUtilEstimada: 5 }, 'normal', desde)).toBe('2026-01-15');
    });

    it('usa 7 días si el ingrediente no trae vida útil', () => {
      expect(calcularFechaCaducidad({ categoria: 'Otros', diasVidaUtilEstimada: null }, 'normal', desde)).toBe('2026-01-17');
    });

    it('ajusta frutas y verduras según la madurez', () => {
      const tomate = { categoria: 'Frutas y Verduras', diasVidaUtilEstimada: 10 };
      expect(calcularFechaCaducidad(tomate, 'verde', desde)).toBe('2026-01-25'); // 15 días
      expect(calcularFechaCaducidad(tomate, 'normal', desde)).toBe('2026-01-20'); // 10 días
      expect(calcularFechaCaducidad(tomate, 'maduro', desde)).toBe('2026-01-14'); // 4 días
    });

    it('no aplica la madurez a otras categorías y nunca deja menos de 1 día', () => {
      expect(calcularFechaCaducidad({ categoria: 'Lácteos y Huevos', diasVidaUtilEstimada: 10 }, 'maduro', desde)).toBe('2026-01-20');
      expect(calcularFechaCaducidad({ categoria: 'Frutas y Verduras', diasVidaUtilEstimada: 1 }, 'maduro', desde)).toBe('2026-01-11');
    });

    it('cruza meses y años', () => {
      expect(calcularFechaCaducidad({ categoria: 'Otros', diasVidaUtilEstimada: 3 }, 'normal', new Date(2026, 11, 30))).toBe('2027-01-02');
    });
  });

  describe('diasRestantes', () => {
    it('devuelve null sin fecha', () => {
      expect(diasRestantes(null, desde)).toBeNull();
    });

    it('cuenta días de calendario, sin importar la hora', () => {
      expect(diasRestantes('2026-01-10', desde)).toBe(0); // vence hoy aunque sean las 23:30
      expect(diasRestantes('2026-01-11T00:00:00', desde)).toBe(1);
      expect(diasRestantes('2026-01-13', desde)).toBe(3);
      expect(diasRestantes('2026-01-08', desde)).toBe(-2);
    });
  });
});
