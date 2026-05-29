import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AuthStore } from '../../store/auth.store';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = `${environment.apiUrl}/usuario`;

  private authStore = inject(AuthStore);
  private http = inject(HttpClient);

  login(credenciales: any): Observable<any> {
    // Mapeamos lo que el HTML manda a lo que el Backend pide (LoginRequestDTO)
    const payload = {
      email: credenciales.username,
      password: credenciales.password
    };

    return this.http.post<any>(`${this.apiUrl}/login`, payload).pipe(
      tap(response => {
        // Actualizamos el Store con el DTO de ChefEnCasa
        this.authStore.setUsuario({
          usuarioId: response.usuarioId,
          nombre: response.nombre,
          email: response.email,
          puntos: response.puntos,
          token: response.token
        });
      })
    );
  }

  estaAutenticado(): boolean {
    return this.authStore.estaLogueado();
  }

  logout(): void {
    // Le avisamos al backend que revoque el token en la tabla ACCESOS_USUARIOS
    this.http.post(`${this.apiUrl}/logout`, {}).subscribe({
      next: () => this.authStore.limpiarSesion(),
      error: () => this.authStore.limpiarSesion() // Forzamos la limpieza local aunque el backend falle
    });
  }

  registrar(nuevoUsuario: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/create`, nuevoUsuario);
  }

  reenviarCodigo(email: string) {
    return this.http.post(`${this.apiUrl}/reenviar-codigo`, { email });
  }

  solicitarCodigoRecuperacion(email: string) {
    return this.http.post(`${this.apiUrl}/forgot-password`, { email });
  }

  resetearContrasena(payload: any) {
    return this.http.post(`${this.apiUrl}/reset-password`, payload);
  }
}
