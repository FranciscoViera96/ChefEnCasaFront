import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { RecetaDetalle, RecetaResumen, RespuestaPaginada } from '../../models';

/** Catálogo de recetas (RecetaController). */
@Injectable({ providedIn: 'root' })
export class RecetaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Receta`;

  /** Listado paginado con búsqueda opcional por texto. */
  obtenerRecetas(pagina = 1, tamanoPagina = 20, busqueda = ''): Observable<RespuestaPaginada<RecetaResumen>> {
    // Ojo: la API recibe el tamaño como `tamañoPagina` (con ñ).
    let params = new HttpParams().set('pagina', pagina).set('tamañoPagina', tamanoPagina);

    const termino = busqueda.trim();
    if (termino) {
      params = params.set('busqueda', termino);
    }

    return this.http.get<RespuestaPaginada<RecetaResumen>>(this.apiUrl, { params });
  }

  /** Detalle completo de una receta (ingredientes, instrucciones y nutrición). */
  obtenerPorId(id: number): Observable<RecetaDetalle> {
    return this.http.get<RecetaDetalle>(`${this.apiUrl}/${id}`);
  }
}
