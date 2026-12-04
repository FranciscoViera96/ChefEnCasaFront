import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { RecetaDetalle, RecetaResumen, Recomendaciones, RespuestaPaginada } from '../../models';

/** Catálogo de recetas (RecetaController). */
@Injectable({ providedIn: 'root' })
export class RecetaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Receta`;

  /**
   * Listado paginado con búsqueda opcional por texto.
   * Con `usuarioId`, la API excluye las recetas que no calzan con su dieta y alergias.
   */
  obtenerRecetas(
    pagina = 1,
    tamanoPagina = 20,
    busqueda = '',
    usuarioId?: string
  ): Observable<RespuestaPaginada<RecetaResumen>> {
    // Ojo: la API recibe el tamaño como `tamañoPagina` (con ñ).
    let params = new HttpParams().set('pagina', pagina).set('tamañoPagina', tamanoPagina);

    const termino = busqueda.trim();
    if (termino) {
      params = params.set('busqueda', termino);
    }
    if (usuarioId) {
      params = params.set('usuarioId', usuarioId);
    }

    return this.http.get<RespuestaPaginada<RecetaResumen>>(this.apiUrl, { params });
  }

  /** Detalle completo de una receta (ingredientes, instrucciones y nutrición). */
  obtenerPorId(id: number): Observable<RecetaDetalle> {
    return this.http.get<RecetaDetalle>(`${this.apiUrl}/${id}`);
  }

  /** Recetas según la despensa: las que se pueden cocinar y a las que les falta poco. */
  obtenerRecomendadas(usuarioId: string, limite = 30): Observable<Recomendaciones> {
    const params = new HttpParams().set('usuarioId', usuarioId).set('limite', limite);
    return this.http.get<Recomendaciones>(`${this.apiUrl}/recomendadas`, { params });
  }
}
