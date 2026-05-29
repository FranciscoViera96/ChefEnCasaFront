import { Injectable, signal, computed, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export interface UsuarioSesion {
  usuarioId: string;
  nombre: string;
  email: string;
  puntos: number;
  token: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthStore {
  private _usuario = signal<UsuarioSesion | null>(null);

  usuario = this._usuario.asReadonly();
  estaLogueado = computed(() => !!this._usuario());

  // Inyectamos el ID de la plataforma (Servidor o Navegador)
  private platformId = inject(PLATFORM_ID);

  constructor() {
    // MAGIA SSR: Solo buscamos en localStorage si estamos corriendo en el navegador web
    if (isPlatformBrowser(this.platformId)) {
      const sesionGuardada = localStorage.getItem('chef_sesion');
      if (sesionGuardada) {
        this._usuario.set(JSON.parse(sesionGuardada));
      }
    }
  }

  setUsuario(datos: UsuarioSesion) {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('chef_sesion', JSON.stringify(datos));
    }
    this._usuario.set(datos);
  }

  limpiarSesion() {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('chef_sesion');
    }
    this._usuario.set(null);
  }
}
