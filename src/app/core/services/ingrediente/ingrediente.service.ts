import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface Ingrediente {
  ingredienteId: number;
  nombreEspanol: string;
  nombreOriginal?: string;
  imagenUrl?: string;
  categoria: string;
  diasVidaUtilEstimada: number;
}

@Injectable({
  providedIn: 'root'
})
export class IngredienteService {
  private apiUrl = `${environment.apiUrl}/Ingrediente`;
  private apiUrlPlural = `${environment.apiUrl}/Ingredientes`;
  private http = inject(HttpClient);

  obtenerPorId(id: number): Observable<Ingrediente> {
    return this.http.get<Ingrediente>(`${this.apiUrl}/${id}`);
  }

  buscar(termino: string, limite: number = 20): Observable<Ingrediente[]> {
    const params = new HttpParams()
      .set('termino', termino)
      .set('limite', limite.toString());
    return this.http.get<Ingrediente[]>(`${this.apiUrlPlural}/buscar`, { params });
  }

  obtenerPorCategoria(categoria: string, limite: number = 50): Observable<Ingrediente[]> {
    const params = new HttpParams().set('limite', limite.toString());
    return this.http.get<Ingrediente[]>(
      `${this.apiUrlPlural}/categoria/${encodeURIComponent(categoria)}`,
      { params }
    );
  }
}
