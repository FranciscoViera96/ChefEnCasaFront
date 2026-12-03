import { Injectable, inject } from '@angular/core';
import { ToastController } from '@ionic/angular/standalone';

export type ColorNotificacion = 'success' | 'warning' | 'danger' | 'medium';

/** Mensajes breves (toasts) con un estilo común en toda la app. */
@Injectable({ providedIn: 'root' })
export class NotificacionService {
  private readonly toastCtrl = inject(ToastController);

  async mostrar(message: string, color: ColorNotificacion = 'medium', duration = 2000): Promise<void> {
    const toast = await this.toastCtrl.create({ message, color, duration, position: 'top' });
    await toast.present();
  }

  exito(message: string): Promise<void> {
    return this.mostrar(message, 'success');
  }

  aviso(message: string): Promise<void> {
    return this.mostrar(message, 'warning');
  }

  error(message: string): Promise<void> {
    return this.mostrar(message, 'danger', 2500);
  }
}
