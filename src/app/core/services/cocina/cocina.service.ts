import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CocinarRequest, EvaluacionFaltantes, ResultadoCocina } from '../../models';

/** Preparar recetas contra la despensa (CocinaController). */
@Injectable({ providedIn: 'root' })
export class CocinaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Cocina`;

  /**
   * Cocina la receta: descuenta los ingredientes de la despensa (primero
   * los lotes que vencen antes), registra el historial y suma puntos.
   * Responde 400 `{ error }` si falta stock.
   */
  preparar(datos: CocinarRequest): Observable<ResultadoCocina> {
    return this.http.post<ResultadoCocina>(`${this.apiUrl}/preparar`, datos);
  }

  /** Qué ingredientes de la receta faltan (o no alcanzan) en la despensa del usuario. */
  evaluarFaltantes(recetaId: number, usuarioId: string): Observable<EvaluacionFaltantes> {
    const params = new HttpParams().set('usuarioId', usuarioId);
    return this.http.get<EvaluacionFaltantes>(`${this.apiUrl}/evaluar-faltantes/${recetaId}`, { params });
  }
}
