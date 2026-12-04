import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AgregarAlmacenRequest, EditarLoteRequest, ItemAlmacen, MensajeResponse } from '../../models';

/**
 * Despensa del usuario (AlmacenController).
 * Las reglas de caducidad están en core/utils/caducidad.ts.
 */
@Injectable({ providedIn: 'root' })
export class AlmacenService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Almacen`;

  listarPorUsuario(usuarioId: string): Observable<ItemAlmacen[]> {
    return this.http.get<ItemAlmacen[]>(`${this.apiUrl}/${usuarioId}`);
  }

  agregar(item: AgregarAlmacenRequest): Observable<MensajeResponse> {
    return this.http.post<MensajeResponse>(`${this.apiUrl}/agregar`, item);
  }

  agregarLista(items: AgregarAlmacenRequest[]): Observable<MensajeResponse> {
    return this.http.post<MensajeResponse>(`${this.apiUrl}/agregar-lista`, items);
  }

  /** Corrige cantidad (g/ml), caducidad o si es perecedero de un lote. */
  editar(usuarioId: string, almacenId: string, datos: EditarLoteRequest): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${usuarioId}/${almacenId}`, datos);
  }

  eliminar(usuarioId: string, almacenId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${usuarioId}/${almacenId}`);
  }
}
