import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ActualizarPerfilSaludRequest, PerfilSalud } from '../../models';

/** Perfil de salud: datos físicos, dieta y alergias (PerfilSaludController). */
@Injectable({ providedIn: 'root' })
export class SaludService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/PerfilSalud`;

  /** Devuelve `null` si el usuario aún no configura su perfil (la API responde 404). */
  obtenerPerfil(usuarioId: string): Observable<PerfilSalud | null> {
    return this.http.get<PerfilSalud>(`${this.apiUrl}/${usuarioId}`).pipe(
      catchError((err: unknown) =>
        err instanceof HttpErrorResponse && err.status === 404 ? of(null) : throwError(() => err)
      )
    );
  }

  /** Crea o actualiza el perfil. IMC, calorías y macros los calcula la API. */
  actualizar(datos: ActualizarPerfilSaludRequest): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/actualizar`, datos);
  }
}
