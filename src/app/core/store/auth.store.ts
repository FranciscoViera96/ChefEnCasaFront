import { Injectable, computed, signal } from '@angular/core';
import { UsuarioSesion } from '../models';

const CLAVE_SESION = 'chef_sesion';

/**
 * Estado de la sesión del usuario, persistido en localStorage.
 * TODO (Capacitor): migrar a @capacitor/preferences o almacenamiento seguro.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly _usuario = signal<UsuarioSesion | null>(leerSesionGuardada());

  readonly usuario = this._usuario.asReadonly();
  readonly token = computed(() => this._usuario()?.token ?? null);
  readonly estaLogueado = computed(() => !!this._usuario());

  setUsuario(datos: UsuarioSesion): void {
    localStorage.setItem(CLAVE_SESION, JSON.stringify(datos));
    this._usuario.set(datos);
  }

  /** Actualiza datos de la sesión (p. ej. nombre o puntos) sin tocar el token. */
  actualizarDatos(cambios: Partial<Pick<UsuarioSesion, 'nombre' | 'puntos'>>): void {
    const actual = this._usuario();
    if (!actual) return;
    this.setUsuario({ ...actual, ...cambios });
  }

  limpiarSesion(): void {
    localStorage.removeItem(CLAVE_SESION);
    this._usuario.set(null);
  }
}

function leerSesionGuardada(): UsuarioSesion | null {
  try {
    const guardada = localStorage.getItem(CLAVE_SESION);
    if (!guardada) return null;
    const sesion = JSON.parse(guardada) as Partial<UsuarioSesion>;
    return sesion?.token && sesion.usuarioId ? (sesion as UsuarioSesion) : null;
  } catch {
    localStorage.removeItem(CLAVE_SESION);
    return null;
  }
}
