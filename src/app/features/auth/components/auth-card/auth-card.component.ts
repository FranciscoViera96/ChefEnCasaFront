import { Component, input } from '@angular/core';
import { IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle } from '@ionic/angular/standalone';

/** Tarjeta centrada común a las pantallas de autenticación. */
@Component({
  selector: 'app-auth-card',
  imports: [IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent],
  template: `
    <div class="flex flex-col justify-center items-center min-h-full">
      <ion-card class="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl">
        <ion-card-header class="text-center pb-0 mt-4">
          <ion-card-title class="text-2xl font-bold text-white">{{ titulo() }}</ion-card-title>
          @if (subtitulo()) {
          <ion-card-subtitle class="text-gray-400 mt-1">{{ subtitulo() }}</ion-card-subtitle>
          }
        </ion-card-header>
        <ion-card-content class="pt-6">
          <ng-content />
        </ion-card-content>
      </ion-card>
    </div>
  `
})
export class AuthCardComponent {
  readonly titulo = input.required<string>();
  readonly subtitulo = input<string>('');
}
