import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Ingrediente } from '../../models';

/** Catálogo de ingredientes (IngredientesController). */
@Injectable({ providedIn: 'root' })
export class IngredienteService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Ingredientes`;

  obtenerPorId(id: number): Observable<Ingrediente> {
    return this.http.get<Ingrediente>(`${this.apiUrl}/${id}`);
  }

  /** Busca por nombre (español u original). La API exige al menos 2 caracteres. */
  buscar(termino: string, limite = 20): Observable<Ingrediente[]> {
    const params = new HttpParams().set('termino', termino).set('limite', limite);
    return this.http.get<Ingrediente[]>(`${this.apiUrl}/buscar`, { params });
  }

  obtenerPorCategoria(categoria: string, limite = 50): Observable<Ingrediente[]> {
    const params = new HttpParams().set('limite', limite);
    return this.http.get<Ingrediente[]>(`${this.apiUrl}/categoria/${encodeURIComponent(categoria)}`, { params });
  }
}
