// Contratos de PerfilSaludController.

export type Sexo = 'M' | 'F';
export type NivelActividad = 'Sedentario' | 'Ligera' | 'Moderada' | 'Intensa' | 'Muy intensa';
export type MetaFisica = 'Bajar de Peso' | 'Mantener Peso' | 'Ganar Masa Muscular';

/** Alergia elegida por el usuario (la API agrega por su cuenta los ingredientes equivalentes). */
export interface AlergiaItem {
  ingredienteId: number;
  nombreIngrediente: string;
}

/** GET /PerfilSalud/{usuarioId} (PerfilSaludDTO). Los valores calculados vienen del backend. */
export interface PerfilSalud {
  sexo: Sexo | null;
  /** `YYYY-MM-DD` */
  fechaNacimiento: string | null;
  /** kg */
  peso: number;
  /** cm */
  altura: number;
  nivelActividad: NivelActividad;
  metaFisica: MetaFisica;

  imc: number;
  tmb: number;
  /** Calorías diarias objetivo según la meta. */
  necesidadCalorica: number;
  /** Gasto diario total: el máximo para no subir de peso. */
  caloriasMantencion: number;
  objetivoProteinas: number;
  objetivoCarbohidratos: number;
  objetivoGrasas: number;

  esVegetariano: boolean;
  esVegano: boolean;
  esCeliaco: boolean;
  intoleranteLactosa: boolean;

  ultimaActualizacion: string;
  alergias: AlergiaItem[];
}

/** POST /PerfilSalud/actualizar (ActualizarPerfilSaludDTO). */
export interface ActualizarPerfilSaludRequest {
  usuarioId: string;
  sexo: Sexo;
  /** `YYYY-MM-DD` */
  fechaNacimiento: string;
  peso: number;
  altura: number;
  nivelActividad: NivelActividad;
  metaFisica: MetaFisica;
  esVegetariano: boolean;
  esVegano: boolean;
  esCeliaco: boolean;
  intoleranteLactosa: boolean;
  alergiasIngredienteIds: number[];
}
