import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, finalize, map, of, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  LoginRequest,
  LoginResponse,
  MensajeResponse,
  RegistroRequest,
  ResetPasswordRequest,
  VerificarCuentaRequest
} from '../../models';
import { AuthStore } from '../../store/auth.store';
import { RecordatoriosService } from '../plataforma/recordatorios.service';

/** Autenticación y ciclo de vida de la cuenta (UsuarioController). */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly authStore = inject(AuthStore);
  private readonly recordatorios = inject(RecordatoriosService);
  private readonly apiUrl = `${environment.apiUrl}/usuario`;

  /** Inicia sesión y guarda la sesión en el store. 403 = cuenta sin verificar. */
  login(credenciales: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/login`, credenciales)
      .pipe(tap((sesion) => this.authStore.setUsuario(sesion)));
  }

  /**
   * Revoca el token en el backend y limpia la sesión local.
   * La limpieza local (sesión y avisos de vencimiento) ocurre siempre, aunque el backend falle.
   */
  logout(): Observable<void> {
    return this.http.post<unknown>(`${this.apiUrl}/logout`, {}).pipe(
      map(() => undefined),
      catchError(() => of(undefined)),
      finalize(() => {
        this.authStore.limpiarSesion();
        void this.recordatorios.cancelarTodos();
      })
    );
  }

  registrar(datos: RegistroRequest): Observable<MensajeResponse> {
    return this.http.post<MensajeResponse>(`${this.apiUrl}/create`, datos);
  }

  verificarCuenta(datos: VerificarCuentaRequest): Observable<MensajeResponse> {
    return this.http.post<MensajeResponse>(`${this.apiUrl}/verificar`, datos);
  }

  reenviarCodigo(email: string): Observable<MensajeResponse> {
    return this.http.post<MensajeResponse>(`${this.apiUrl}/reenviar-codigo`, { email });
  }

  solicitarCodigoRecuperacion(email: string): Observable<MensajeResponse> {
    return this.http.post<MensajeResponse>(`${this.apiUrl}/forgot-password`, { email });
  }

  resetearContrasena(datos: ResetPasswordRequest): Observable<MensajeResponse> {
    return this.http.post<MensajeResponse>(`${this.apiUrl}/reset-password`, datos);
  }
}
