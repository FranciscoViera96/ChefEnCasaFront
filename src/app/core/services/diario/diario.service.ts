import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AgrupacionHistorial,
  Consumo,
  HistorialCalorias,
  RegistrarConsumoRequest,
  RegistroPeso,
  ResumenDiario
} from '../../models';

/** Diario de comidas, resúmenes y peso. Las fechas viajan en la hora local del usuario. */
@Injectable({ providedIn: 'root' })
export class DiarioService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/PerfilSalud`;

  registrarConsumo(usuarioId: string, datos: RegistrarConsumoRequest): Observable<{ message: string; consumoId: number; calorias: number }> {
    return this.http.post<{ message: string; consumoId: number; calorias: number }>(`${this.apiUrl}/${usuarioId}/consumo`, datos);
  }

  /** @param fecha `YYYY-MM-DD` local. */
  listarConsumos(usuarioId: string, fecha: string): Observable<Consumo[]> {
    return this.http.get<Consumo[]>(`${this.apiUrl}/${usuarioId}/consumos`, { params: { fecha } });
  }

  eliminarConsumo(usuarioId: string, consumoId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${usuarioId}/consumos/${consumoId}`);
  }

  /** @param fecha `YYYY-MM-DD` local. */
  resumenDiario(usuarioId: string, fecha: string): Observable<ResumenDiario> {
    return this.http.get<ResumenDiario>(`${this.apiUrl}/${usuarioId}/resumen-diario`, { params: { fecha } });
  }

  historialCalorias(usuarioId: string, desde: string, hasta: string, agrupacion: AgrupacionHistorial): Observable<HistorialCalorias> {
    const params = new HttpParams().set('desde', desde).set('hasta', hasta).set('agrupacion', agrupacion);
    return this.http.get<HistorialCalorias>(`${this.apiUrl}/${usuarioId}/historial-calorias`, { params });
  }

  /** Registra el peso (kg). La API también actualiza el perfil y recalcula las metas. */
  registrarPeso(usuarioId: string, nuevoPeso: number, fechaLocal: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/${usuarioId}/peso`, { nuevoPeso, fechaLocal });
  }

  historialPeso(usuarioId: string, desde: string, hasta: string): Observable<RegistroPeso[]> {
    return this.http.get<RegistroPeso[]>(`${this.apiUrl}/${usuarioId}/peso`, { params: { desde, hasta } });
  }
}
