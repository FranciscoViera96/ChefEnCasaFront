// Contratos del diario de comidas y del peso (PerfilSaludController).

export type TipoComida = 'Desayuno' | 'Almuerzo' | 'Once' | 'Cena' | 'Snack';
export type AgrupacionHistorial = 'dia' | 'mes';

/** Comida registrada (ConsumoDTO). */
export interface Consumo {
  consumoId: number;
  tipoComida: TipoComida;
  recetaId: number | null;
  tituloReceta: string | null;
  imagenUrlReceta: string | null;
  descripcionManual: string | null;
  calorias: number;
  proteinas: number;
  carbohidratos: number;
  grasas: number;
  /** Fecha y hora local, sin zona. */
  fechaConsumo: string;
}

/**
 * POST /PerfilSalud/{id}/consumo (RegistrarConsumoDTO).
 * Con `recetaId` la API calcula calorías y macros según `porciones`.
 */
export interface RegistrarConsumoRequest {
  tipoComida: TipoComida;
  recetaId?: number | null;
  porciones?: number | null;
  descripcionManual?: string | null;
  calorias?: number;
  proteinas?: number;
  carbohidratos?: number;
  grasas?: number;
  /** `YYYY-MM-DDTHH:mm:ss` en la hora local del usuario. */
  fechaLocal: string;
}

/** GET /PerfilSalud/{id}/resumen-diario?fecha= (ResumenDiarioDTO). */
export interface ResumenDiario {
  fecha: string;
  totalCalorias: number;
  totalProteinas: number;
  totalCarbohidratos: number;
  totalGrasas: number;
  caloriasRestantes: number;
  /** false: el usuario no tiene perfil de salud y las metas son por defecto. */
  tienePerfil: boolean;
  metaCalorias: number;
  /** Máximo diario para no subir de peso. */
  caloriasMantencion: number;
  objetivoProteinas: number;
  objetivoCarbohidratos: number;
  objetivoGrasas: number;
}

export interface PuntoHistorialCalorias {
  /** `YYYY-MM-DD`: el día, o el primer día del mes. */
  inicio: string;
  caloriasTotales: number;
  diasRegistrados: number;
  /** Promedio por día con registros. */
  promedioDiario: number;
  promedioProteinas: number;
  promedioCarbohidratos: number;
  promedioGrasas: number;
}

/** GET /PerfilSalud/{id}/historial-calorias (HistorialCaloriasDTO). */
export interface HistorialCalorias {
  agrupacion: AgrupacionHistorial;
  metaCalorias: number;
  caloriasMantencion: number;
  puntos: PuntoHistorialCalorias[];
}

/** GET /PerfilSalud/{id}/peso (RegistroPesoDTO). */
export interface RegistroPeso {
  historialPesoId: number;
  /** kg */
  peso: number;
  fechaRegistro: string;
}
