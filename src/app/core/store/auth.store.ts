import { Injectable, computed, inject, signal } from '@angular/core';
import { UsuarioSesion } from '../models';
import { AlmacenamientoSesion } from '../services/plataforma/almacenamiento-sesion';

const CLAVE_SESION = 'chef_sesion';

/**
 * Estado de la sesión del usuario.
 * En web se lee de localStorage al crear el store; en la app nativa se guarda en el
 * almacenamiento seguro del teléfono y se carga con `inicializar()` antes de arrancar
 * el router (ver app.config.ts).
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly almacenamiento = inject(AlmacenamientoSesion);
  private readonly _usuario = signal<UsuarioSesion | null>(this.leerInicial());

  readonly usuario = this._usuario.asReadonly();
  readonly token = computed(() => this._usuario()?.token ?? null);
  readonly estaLogueado = computed(() => !!this._usuario());

  /** Web: lectura inmediata; una sesión corrupta se borra. Nativo: se espera a `inicializar()`. */
  private leerInicial(): UsuarioSesion | null {
    const guardada = this.almacenamiento.leerSincrono(CLAVE_SESION);
    const sesion = interpretarSesion(guardada);
    if (guardada && !sesion) localStorage.removeItem(CLAVE_SESION);
    return sesion;
  }

  /** Carga la sesión guardada (en nativo, desde el almacenamiento seguro). */
  async inicializar(): Promise<void> {
    if (!this.almacenamiento.esNativo) return;

    let guardada = await this.almacenamiento.leer(CLAVE_SESION);
    // Una versión anterior de la app guardaba la sesión en localStorage: se migra y se borra.
    const antigua = localStorage.getItem(CLAVE_SESION);
    if (!guardada && antigua) {
      guardada = antigua;
      await this.almacenamiento.guardar(CLAVE_SESION, antigua);
    }
    localStorage.removeItem(CLAVE_SESION);

    const sesion = interpretarSesion(guardada);
    if (!sesion && guardada) await this.almacenamiento.eliminar(CLAVE_SESION);
    this._usuario.set(sesion);
  }

  setUsuario(datos: UsuarioSesion): void {
    this._usuario.set(datos);
    void this.almacenamiento.guardar(CLAVE_SESION, JSON.stringify(datos));
  }

  /** Actualiza datos de la sesión (p. ej. nombre o puntos) sin tocar el token. */
  actualizarDatos(cambios: Partial<Pick<UsuarioSesion, 'nombre' | 'puntos'>>): void {
    const actual = this._usuario();
    if (!actual) return;
    this.setUsuario({ ...actual, ...cambios });
  }

  limpiarSesion(): void {
    this._usuario.set(null);
    void this.almacenamiento.eliminar(CLAVE_SESION);
  }
}

/** Sesión válida a partir del texto guardado, o null (vacío, corrupto o incompleto). */
function interpretarSesion(guardada: string | null): UsuarioSesion | null {
  if (!guardada) return null;
  try {
    const sesion = JSON.parse(guardada) as Partial<UsuarioSesion>;
    return sesion?.token && sesion.usuarioId ? (sesion as UsuarioSesion) : null;
  } catch {
    return null;
  }
}
