import { Injectable, inject } from '@angular/core';
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { PLATAFORMA_NATIVA } from './plataforma';

/**
 * Dónde se guarda la sesión (token incluido).
 * - App nativa: almacenamiento seguro del sistema (Keystore en Android, Keychain en iOS).
 * - Navegador: localStorage (no hay nada más seguro disponible sin cookies del servidor).
 */
@Injectable({ providedIn: 'root' })
export class AlmacenamientoSesion {
  readonly esNativo = inject(PLATAFORMA_NATIVA);

  /** Lectura inmediata: solo en web. En nativo la sesión llega con `leer()` al iniciar la app. */
  leerSincrono(clave: string): string | null {
    return this.esNativo ? null : localStorage.getItem(clave);
  }

  async leer(clave: string): Promise<string | null> {
    if (!this.esNativo) return localStorage.getItem(clave);
    try {
      return (await SecureStoragePlugin.get({ key: clave })).value;
    } catch {
      return null; // el plugin lanza error cuando la clave no existe
    }
  }

  async guardar(clave: string, valor: string): Promise<void> {
    if (!this.esNativo) {
      localStorage.setItem(clave, valor);
      return;
    }
    await SecureStoragePlugin.set({ key: clave, value: valor });
  }

  async eliminar(clave: string): Promise<void> {
    localStorage.removeItem(clave); // también limpia restos de versiones anteriores
    if (!this.esNativo) return;
    try {
      await SecureStoragePlugin.remove({ key: clave });
    } catch {
      // no existía
    }
  }
}
