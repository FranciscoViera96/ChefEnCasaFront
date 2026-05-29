import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Ingrediente } from '../ingrediente/ingrediente.service';

export type EstadoMadurez = 'verde' | 'maduro' | 'normal';

export interface ItemAlmacenRequest {
  usuarioId: string;
  ingredienteId: number;
  cantidad: number;
  unidadDeMedida: string;
  esPerecedero: boolean;
  fechaCaducidad: string | null; // ISO
}

export interface ItemAlmacen {
  usuarioId: string;
  ingredienteId: number;
  nombreIngrediente?: string;
  imagenUrl?: string;
  categoria?: string;
  cantidad: number;
  unidadDeMedida: string;
  esPerecedero: boolean;
  fechaCaducidad: string | null;
}

const CATEGORIA_FRUTAS_VERDURAS = 'Frutas y Verduras';

// Multiplicadores sobre la vida útil estimada según madurez
const FACTOR_MADUREZ: Record<EstadoMadurez, number> = {
  verde: 1.5,   // dura más
  normal: 1.0,
  maduro: 0.4   // dura menos
};

@Injectable({
  providedIn: 'root'
})
export class AlmacenService {
  private apiUrl = `${environment.apiUrl}/Almacen`;
  private http = inject(HttpClient);

  listarPorUsuario(usuarioId: string): Observable<ItemAlmacen[]> {
    return this.http.get<ItemAlmacen[]>(`${this.apiUrl}/${usuarioId}`);
  }

  agregarLista(items: ItemAlmacenRequest[]): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/agregar-lista`, items);
  }

  // ---- Helpers de negocio ----

  esFrutaOVerdura(ingrediente: Pick<Ingrediente, 'categoria'>): boolean {
    return (ingrediente.categoria ?? '')
      .toLowerCase()
      .includes(CATEGORIA_FRUTAS_VERDURAS.toLowerCase());
  }

  // Calcula la fecha de caducidad. Para frutas/verduras ajusta por madurez.
  // Para el resto usa los días estimados del ingrediente.
  calcularFechaCaducidad(
    ingrediente: Ingrediente,
    madurez: EstadoMadurez = 'normal'
  ): Date {
    const diasBase = ingrediente.diasVidaUtilEstimada || 7;
    const dias = this.esFrutaOVerdura(ingrediente)
      ? Math.max(1, Math.round(diasBase * FACTOR_MADUREZ[madurez]))
      : diasBase;

    const fecha = new Date();
    fecha.setDate(fecha.getDate() + dias);
    return fecha;
  }
}
