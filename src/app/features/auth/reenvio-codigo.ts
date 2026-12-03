import { DestroyRef, Signal, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, map, take, timer } from 'rxjs';

/** Segundos de espera antes de permitir reenviar un código. */
export const ESPERA_REENVIO_SEGUNDOS = 60;

/**
 * Cuenta regresiva para limitar el reenvío de códigos por correo.
 * Se detiene sola al destruir el componente.
 */
export class CuentaRegresiva {
  private readonly _segundos = signal(0);
  private suscripcion?: Subscription;

  readonly segundos: Signal<number> = this._segundos.asReadonly();

  constructor(private readonly destroyRef: DestroyRef) {}

  iniciar(segundos = ESPERA_REENVIO_SEGUNDOS): void {
    this.suscripcion?.unsubscribe();
    // El valor inicial se fija de inmediato para bloquear el botón sin esperar al primer tick.
    this._segundos.set(segundos);
    this.suscripcion = timer(1000, 1000)
      .pipe(
        take(segundos),
        map((transcurridos) => segundos - transcurridos - 1),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((restantes) => this._segundos.set(restantes));
  }
}
