import { InjectionToken, Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ActionPerformed, LocalNotifications, LocalNotificationsPlugin } from '@capacitor/local-notifications';
import { firstValueFrom } from 'rxjs';

import { AuthStore } from '../../store/auth.store';
import { LoteParaRecordatorio, planificarRecordatorios } from '../../utils/recordatorios';
import { AlmacenService } from '../almacen/almacen.service';
import { PLATAFORMA_NATIVA } from './plataforma';

const RUTA_DESPENSA = '/tabs/inventario';

/** Lo que usamos del plugin de notificaciones locales. */
export type NotificacionesLocales = Pick<
  LocalNotificationsPlugin,
  'checkPermissions' | 'requestPermissions' | 'getPending' | 'cancel' | 'schedule'
> & {
  /** Se ejecuta cuando el usuario toca un aviso. */
  alTocar(accion: (evento: ActionPerformed) => void): Promise<unknown>;
};

/**
 * Plugin de notificaciones locales (token para reemplazarlo en las pruebas).
 * Se envuelve en un objeto normal: el proxy de Capacitor responde a cualquier propiedad
 * (p. ej. `ngOnDestroy` o `then`) y Angular o un `await` lo invocarían por error.
 */
export const NOTIFICACIONES_LOCALES = new InjectionToken<NotificacionesLocales>('NOTIFICACIONES_LOCALES', {
  providedIn: 'root',
  factory: () => ({
    checkPermissions: () => LocalNotifications.checkPermissions(),
    requestPermissions: () => LocalNotifications.requestPermissions(),
    getPending: () => LocalNotifications.getPending(),
    cancel: (opciones) => LocalNotifications.cancel(opciones),
    schedule: (opciones) => LocalNotifications.schedule(opciones),
    alTocar: (accion) => LocalNotifications.addListener('localNotificationActionPerformed', accion)
  })
});

/**
 * Avisos locales de vencimiento ("Tu yogur vence mañana").
 * Solo funcionan en la app nativa; en el navegador todos los métodos no hacen nada.
 * Cada sincronización reemplaza los avisos pendientes por los de la despensa actual.
 */
@Injectable({ providedIn: 'root' })
export class RecordatoriosService {
  private readonly almacenService = inject(AlmacenService);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly notificaciones = inject(NOTIFICACIONES_LOCALES);

  readonly disponible = inject(PLATAFORMA_NATIVA);
  private escuchando = false;

  /** Al tocar un aviso se abre la despensa. Se llama una vez al iniciar la app. */
  async escucharToques(): Promise<void> {
    if (!this.disponible || this.escuchando) return;
    this.escuchando = true;
    await this.notificaciones.alTocar((evento) => {
      const ruta = (evento.notification.extra as { ruta?: string } | undefined)?.ruta ?? RUTA_DESPENSA;
      void this.router.navigateByUrl(ruta);
    });
  }

  /** Reprograma los avisos con los lotes dados. Devuelve cuántos quedaron programados. */
  async programar(lotes: readonly LoteParaRecordatorio[], ahora: Date = new Date()): Promise<number> {
    if (!this.disponible) return 0;
    if (!(await this.tienePermiso())) return 0;

    await this.cancelarTodos();
    const recordatorios = planificarRecordatorios(lotes, ahora);
    if (recordatorios.length === 0) return 0;

    await this.notificaciones.schedule({
      notifications: recordatorios.map((r) => ({
        id: r.id,
        title: r.titulo,
        body: r.cuerpo,
        schedule: { at: r.fecha, allowWhileIdle: true },
        extra: { ruta: RUTA_DESPENSA }
      }))
    });
    return recordatorios.length;
  }

  /** Lee la despensa del usuario y reprograma. Los errores no interrumpen a quien llama. */
  async sincronizar(): Promise<void> {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!this.disponible || !usuarioId) return;
    try {
      await this.programar(await firstValueFrom(this.almacenService.listarPorUsuario(usuarioId)));
    } catch (err) {
      console.warn('No se pudieron programar los avisos de vencimiento', err);
    }
  }

  /** Quita los avisos pendientes (p. ej. al cerrar sesión). */
  async cancelarTodos(): Promise<void> {
    if (!this.disponible) return;
    const { notifications } = await this.notificaciones.getPending();
    if (notifications.length > 0) {
      await this.notificaciones.cancel({ notifications: notifications.map((n) => ({ id: n.id })) });
    }
  }

  /** Pide permiso la primera vez; si el usuario lo negó, no insiste. */
  private async tienePermiso(): Promise<boolean> {
    let { display } = await this.notificaciones.checkPermissions();
    if (display === 'prompt' || display === 'prompt-with-rationale') {
      ({ display } = await this.notificaciones.requestPermissions());
    }
    return display === 'granted';
  }
}
