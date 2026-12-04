import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AgregarFaltantesRequest, IngredienteFaltante, ListaCompra, MensajeResponse } from '../../models';

/** Lista de compras del usuario (ListaCompraController). */
@Injectable({ providedIn: 'root' })
export class ListaCompraService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/ListaCompra`;

  obtener(usuarioId: string): Observable<ListaCompra> {
    return this.http.get<ListaCompra>(`${this.apiUrl}/${usuarioId}`);
  }

  /** Agrega faltantes (en g/ml). Si un ingrediente ya está en la lista, se suma la cantidad. */
  agregarFaltantes(usuarioId: string, faltantes: IngredienteFaltante[]): Observable<MensajeResponse> {
    const body: AgregarFaltantesRequest = {
      usuarioId,
      items: faltantes.map((f) => ({
        ingredienteId: f.ingredienteId,
        cantidadFaltante: f.cantidadFaltanteGramos,
        unidadMedidaSugerida: 'gramos'
      }))
    };
    return this.http.post<MensajeResponse>(`${this.apiUrl}/agregar-faltantes`, body);
  }

  marcarComprado(usuarioId: string, detalleId: number, comprado: boolean): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${usuarioId}/items/${detalleId}`, { comprado });
  }

  quitar(usuarioId: string, detalleId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${usuarioId}/items/${detalleId}`);
  }

  /** Lo marcado como comprado entra a la despensa y sale de la lista. */
  pasarADespensa(usuarioId: string): Observable<{ movidos: number; message: string }> {
    return this.http.post<{ movidos: number; message: string }>(`${this.apiUrl}/${usuarioId}/pasar-a-despensa`, {});
  }
}
