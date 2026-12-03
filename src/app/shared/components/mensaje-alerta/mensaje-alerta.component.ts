import { Component, computed, input } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';
import { alertCircle, checkmarkCircle } from 'ionicons/icons';

export type TipoMensaje = 'error' | 'exito';

/** Aviso destacado para formularios (error o éxito). */
@Component({
  selector: 'app-mensaje-alerta',
  imports: [IonIcon],
  template: `
    <div class="flex items-center p-3 mb-6 text-sm rounded-lg border" [class]="clases()" role="alert">
      <ion-icon [icon]="icono()" class="mr-2 text-xl shrink-0"></ion-icon>
      <span class="font-bold">{{ mensaje() }}</span>
    </div>
  `
})
export class MensajeAlertaComponent {
  readonly mensaje = input.required<string>();
  readonly tipo = input<TipoMensaje>('error');

  protected readonly icono = computed(() => (this.tipo() === 'exito' ? checkmarkCircle : alertCircle));
  protected readonly clases = computed(() =>
    this.tipo() === 'exito'
      ? 'text-green-400 bg-green-900/30 border-green-800'
      : 'text-red-400 bg-red-900/30 border-red-800'
  );
}
