import { MetaFisica, NivelActividad, PerfilSalud, Sexo } from '../models';

/**
 * Cálculos nutricionales para la vista previa del perfil de salud.
 * Son los mismos de la API (CalculadoraNutricional.cs): la API guarda sus propios valores,
 * esto solo permite mostrar el resultado mientras el usuario completa el formulario.
 */

export interface OpcionActividad {
  valor: NivelActividad;
  descripcion: string;
  factor: number;
}

export const NIVELES_ACTIVIDAD: readonly OpcionActividad[] = [
  { valor: 'Sedentario', descripcion: 'Poco o nada de ejercicio', factor: 1.2 },
  { valor: 'Ligera', descripcion: 'Ejercicio 1 a 3 días por semana', factor: 1.375 },
  { valor: 'Moderada', descripcion: 'Ejercicio 3 a 5 días por semana', factor: 1.55 },
  { valor: 'Intensa', descripcion: 'Ejercicio 6 a 7 días por semana', factor: 1.725 },
  { valor: 'Muy intensa', descripcion: 'Trabajo físico o doble entrenamiento', factor: 1.9 }
];

export const METAS_FISICAS: readonly { valor: MetaFisica; descripcion: string }[] = [
  { valor: 'Bajar de Peso', descripcion: '500 kcal menos al día' },
  { valor: 'Mantener Peso', descripcion: 'Comer lo que gastas' },
  { valor: 'Ganar Masa Muscular', descripcion: '300 kcal más al día' }
];

/** Rangos aceptados por la API. */
export const LIMITES_SALUD = {
  pesoMin: 20,
  pesoMax: 350,
  alturaMin: 100,
  alturaMax: 250,
  edadMin: 14,
  edadMax: 100
} as const;

export interface DatosFisicos {
  pesoKg: number;
  alturaCm: number;
  edad: number;
  sexo: Sexo;
  nivelActividad: NivelActividad;
  meta: MetaFisica;
}

export interface ResultadoNutricional {
  imc: number;
  tmb: number;
  caloriasMantencion: number;
  caloriasObjetivo: number;
  proteinas: number;
  carbohidratos: number;
  grasas: number;
}

/** Redondeo como `Math.Round` de .NET (al par en los .5), para dar los mismos números que la API. */
function redondearComoNet(valor: number, decimales = 0): number {
  const factor = 10 ** decimales;
  const x = valor * factor;
  const piso = Math.floor(x);
  const diferencia = x - piso;
  const EPS = 1e-9;
  let entero: number;
  if (Math.abs(diferencia - 0.5) < EPS) entero = piso % 2 === 0 ? piso : piso + 1;
  else entero = Math.round(x);
  return entero / factor;
}

/** Edad cumplida a la fecha `hoy` (fecha `YYYY-MM-DD`, sin zona horaria). */
export function calcularEdad(fechaNacimiento: string, hoy = new Date()): number | null {
  const [anio, mes, dia] = fechaNacimiento.slice(0, 10).split('-').map(Number);
  if (!anio || !mes || !dia) return null;
  let edad = hoy.getFullYear() - anio;
  const mesHoy = hoy.getMonth() + 1;
  if (mesHoy < mes || (mesHoy === mes && hoy.getDate() < dia)) edad--;
  return edad;
}

export function calcularImc(pesoKg: number, alturaCm: number): number {
  const metros = alturaCm / 100;
  return redondearComoNet(pesoKg / (metros * metros), 2);
}

/** Ecuación de Mifflin-St Jeor. */
export function calcularTmb(pesoKg: number, alturaCm: number, edad: number, sexo: Sexo): number {
  return redondearComoNet(10 * pesoKg + 6.25 * alturaCm - 5 * edad + (sexo === 'M' ? 5 : -161), 2);
}

export function calcularNutricion(datos: DatosFisicos): ResultadoNutricional {
  const imc = calcularImc(datos.pesoKg, datos.alturaCm);
  const tmb = calcularTmb(datos.pesoKg, datos.alturaCm, datos.edad, datos.sexo);
  const factor = NIVELES_ACTIVIDAD.find((n) => n.valor === datos.nivelActividad)?.factor ?? 1.2;
  const caloriasMantencion = redondearComoNet(tmb * factor);

  const minimo = datos.sexo === 'M' ? 1500 : 1200;
  let caloriasObjetivo = caloriasMantencion;
  if (datos.meta === 'Bajar de Peso') caloriasObjetivo = Math.max(caloriasMantencion - 500, Math.min(minimo, caloriasMantencion));
  if (datos.meta === 'Ganar Masa Muscular') caloriasObjetivo = caloriasMantencion + 300;

  const proteinas = redondearComoNet(datos.pesoKg * (datos.meta === 'Mantener Peso' ? 1.6 : 2));
  const grasas = redondearComoNet((caloriasObjetivo * 0.25) / 9);
  const carbohidratos = Math.max(0, redondearComoNet((caloriasObjetivo - proteinas * 4 - grasas * 9) / 4));

  return { imc, tmb, caloriasMantencion, caloriasObjetivo, proteinas, carbohidratos, grasas };
}

/** Clasificación del IMC según la OMS (adultos). */
export function categoriaImc(imc: number): { texto: string; color: 'warning' | 'success' | 'danger' } {
  if (imc < 18.5) return { texto: 'Bajo peso', color: 'warning' };
  if (imc < 25) return { texto: 'Peso normal', color: 'success' };
  if (imc < 30) return { texto: 'Sobrepeso', color: 'warning' };
  return { texto: 'Obesidad', color: 'danger' };
}

/** Texto corto con los filtros de dieta y alergias activos. */
export function resumirFiltrosSalud(salud: PerfilSalud): string {
  const partes: string[] = [];
  if (salud.esVegano) partes.push('Vegana');
  else if (salud.esVegetariano) partes.push('Vegetariana');
  if (salud.esCeliaco) partes.push('Sin gluten');
  if (salud.intoleranteLactosa) partes.push('Sin lácteos');
  const alergias = salud.alergias?.length ?? 0;
  if (alergias > 0) partes.push(alergias === 1 ? '1 alergia' : `${alergias} alergias`);
  return partes.join(' · ');
}

/** Identifica los filtros que afectan al listado de recetas, para saber si hay que recargarlo. */
export function firmaFiltrosSalud(salud: PerfilSalud | null): string {
  if (!salud) return '';
  const alergias = (salud.alergias ?? []).map((a) => a.ingredienteId).sort((a, b) => a - b);
  return JSON.stringify([salud.esVegano, salud.esVegetariano, salud.esCeliaco, salud.intoleranteLactosa, alergias]);
}
