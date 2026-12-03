import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ActualizarUsuarioRequest, MensajeResponse, PerfilUsuario } from '../../models';

/** Perfil y datos personales del usuario (UsuarioController). */
@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/usuario`;

  obtenerPerfil(usuarioId: string): Observable<PerfilUsuario> {
    return this.http.get<PerfilUsuario>(`${this.apiUrl}/perfil/${usuarioId}`);
  }

  editarPerfil(datos: ActualizarUsuarioRequest): Observable<MensajeResponse> {
    return this.http.put<MensajeResponse>(`${this.apiUrl}/editar`, datos);
  }
}
