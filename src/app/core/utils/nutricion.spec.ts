import { PerfilSalud } from '../models';
import { calcularEdad, firmaFiltrosSalud, resumirFiltrosSalud, calcularImc, calcularNutricion, calcularTmb, categoriaImc } from './nutricion';

// Mismos casos que CalculadoraNutricionalTests.cs de la API.
describe('nutricion', () => {
  it('hombre que mantiene peso con actividad moderada', () => {
    const r = calcularNutricion({ pesoKg: 80, alturaCm: 180, edad: 30, sexo: 'M', nivelActividad: 'Moderada', meta: 'Mantener Peso' });
    expect(r).toEqual({
      imc: 24.69,
      tmb: 1780,
      caloriasMantencion: 2759,
      caloriasObjetivo: 2759,
      proteinas: 128,
      grasas: 77,
      carbohidratos: 388 // 388,5 redondeado al par, como en .NET
    });
  });

  it('bajar de peso no baja del mínimo seguro', () => {
    const r = calcularNutricion({ pesoKg: 60, alturaCm: 165, edad: 25, sexo: 'F', nivelActividad: 'Sedentario', meta: 'Bajar de Peso' });
    expect(r.tmb).toBe(1345.25);
    expect(r.caloriasMantencion).toBe(1614);
    expect(r.caloriasObjetivo).toBe(1200);
    expect(r.proteinas).toBe(120);
  });

  it('ganar masa suma 300', () => {
    const r = calcularNutricion({ pesoKg: 80, alturaCm: 180, edad: 30, sexo: 'M', nivelActividad: 'Moderada', meta: 'Ganar Masa Muscular' });
    expect(r.caloriasObjetivo).toBe(3059);
    expect(r.proteinas).toBe(160);
  });

  it('IMC y TMB', () => {
    expect(calcularImc(70, 175)).toBe(22.86);
    expect(calcularTmb(70, 175, 40, 'F')).toBe(1432.75);
  });

  it('la edad cambia el día del cumpleaños', () => {
    expect(calcularEdad('1996-12-04', new Date(2026, 11, 3))).toBe(29);
    expect(calcularEdad('1996-12-04', new Date(2026, 11, 4))).toBe(30);
    expect(calcularEdad('')).toBeNull();
  });

  it('clasifica el IMC', () => {
    expect(categoriaImc(17).texto).toBe('Bajo peso');
    expect(categoriaImc(22).texto).toBe('Peso normal');
    expect(categoriaImc(27).texto).toBe('Sobrepeso');
    expect(categoriaImc(31).color).toBe('danger');
  });

  it('resume y firma los filtros de salud', () => {
    const salud = {
      esVegano: true,
      esVegetariano: true,
      esCeliaco: true,
      intoleranteLactosa: false,
      alergias: [{ ingredienteId: 5, nombreIngrediente: 'Maní' }, { ingredienteId: 2, nombreIngrediente: 'Leche' }]
    } as PerfilSalud;

    expect(resumirFiltrosSalud(salud)).toBe('Vegana · Sin gluten · 2 alergias');
    expect(resumirFiltrosSalud({ ...salud, esVegano: false, esCeliaco: false, alergias: [] })).toBe('Vegetariana');
    expect(firmaFiltrosSalud(null)).toBe('');
    // El orden de las alergias no cambia la firma
    expect(firmaFiltrosSalud(salud)).toBe(firmaFiltrosSalud({ ...salud, alergias: [...salud.alergias].reverse() }));
    expect(firmaFiltrosSalud(salud)).not.toBe(firmaFiltrosSalud({ ...salud, esCeliaco: false }));
  });
});
