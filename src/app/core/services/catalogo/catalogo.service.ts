import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { environment } from '../../../../environments/environment';

/** Listas fijas de la API (CatalogosController). Se cachean durante la sesión. */
@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Catalogos`;

  private readonly categoriasIngrediente$ = this.http
    .get<string[]>(`${this.apiUrl}/categorias-ingrediente`)
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));

  private readonly unidadesMedida$ = this.http
    .get<string[]>(`${this.apiUrl}/unidades-medida`)
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));

  obtenerCategoriasIngrediente(): Observable<string[]> {
    return this.categoriasIngrediente$;
  }

  obtenerUnidadesMedida(): Observable<string[]> {
    return this.unidadesMedida$;
  }
}
