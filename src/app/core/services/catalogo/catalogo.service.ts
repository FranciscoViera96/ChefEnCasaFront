import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CatalogoService {
  private apiUrl = `${environment.apiUrl}/Catalogos`;
  private http = inject(HttpClient);

  obtenerCategoriasIngrediente(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/categorias-ingrediente`);
  }

  obtenerUnidadesMedida(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/unidades-medida`);
  }
}
