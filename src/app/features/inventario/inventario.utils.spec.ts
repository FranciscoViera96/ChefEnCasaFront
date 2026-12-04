import { ItemAlmacen } from '../../core/models';
import { aFechaLocal, sumarDias } from '../../core/utils/fechas';
import { seccionarDespensa, validarEdicionLote } from './inventario.utils';

const hoy = new Date(2026, 11, 4);
const enDias = (d: number) => aFechaLocal(sumarDias(hoy, d));
const item = (nombre: string, fecha: string | null, esPerecedero = true): ItemAlmacen => ({
  almacenId: nombre,
  ingredienteId: 1,
  nombreIngrediente: nombre,
  imagenUrl: '',
  categoria: '',
  cantidadEnGramosOMl: 100,
  esPerecedero,
  fechaCaducidad: fecha,
  estaVencido: false
});

describe('seccionarDespensa', () => {
  it('separa vencidos, por vencer y el resto, en orden de caducidad', () => {
    const s = seccionarDespensa(
      [
        item('arroz', null, false),
        item('leche', enDias(10)),
        item('tomate', enDias(2)),
        item('cilantro', enDias(0)),
        item('yogur', enDias(-1)),
        item('pan', enDias(3)),
        item('azucar', null, false),
        item('queso', enDias(4))
      ],
      hoy
    );
    expect(s.vencidos.map((i) => i.nombreIngrediente)).toEqual(['yogur']);
    expect(s.porVencer.map((i) => i.nombreIngrediente)).toEqual(['cilantro', 'tomate', 'pan']);
    expect(s.resto.map((i) => i.nombreIngrediente)).toEqual(['queso', 'leche', 'arroz', 'azucar']);
  });

  it('ignora la fecha de lo no perecedero', () => {
    const s = seccionarDespensa([item('sal', enDias(-5), false)], hoy);
    expect(s.vencidos).toEqual([]);
    expect(s.resto.length).toBe(1);
  });
});

describe('validarEdicionLote', () => {
  it('exige cantidad positiva y fecha si es perecedero', () => {
    expect(validarEdicionLote(0, false, null)).toBe('Ingresa una cantidad mayor a 0.');
    expect(validarEdicionLote(Number.NaN, false, null)).toBe('Ingresa una cantidad mayor a 0.');
    expect(validarEdicionLote(200, true, '')).toBe('Elige la fecha de caducidad.');
    expect(validarEdicionLote(200, true, '2026-12-10')).toBeNull();
    expect(validarEdicionLote(200, false, null)).toBeNull();
  });
});
