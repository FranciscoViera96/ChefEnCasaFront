import { InjectionToken } from '@angular/core';
import { Capacitor } from '@capacitor/core';

/** Si la app corre como app nativa (Android/iOS) y no en el navegador. Token para poder probarlo. */
export const PLATAFORMA_NATIVA = new InjectionToken<boolean>('PLATAFORMA_NATIVA', {
  providedIn: 'root',
  factory: () => Capacitor.isNativePlatform()
});
