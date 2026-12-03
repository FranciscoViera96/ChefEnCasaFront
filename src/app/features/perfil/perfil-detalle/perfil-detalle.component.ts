import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonTitle,
  IonToolbar
} from '@ionic/angular/standalone';
import { logOutOutline, personCircleOutline, starOutline } from 'ionicons/icons';

import { AuthService } from '../../../core/services/auth/auth.service';
import { AuthStore } from '../../../core/store/auth.store';

/**
 * Perfil mínimo con los datos de la sesión y cierre de sesión.
 * TODO (etapa 3): datos completos desde GET /usuario/perfil/{id} y edición.
 */
@Component({
  selector: 'app-perfil-detalle',
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonIcon, IonButton, IonSpinner],
  templateUrl: './perfil-detalle.component.html',
  styleUrl: './perfil-detalle.component.scss'
})
export class PerfilDetalleComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly usuario = inject(AuthStore).usuario;
  readonly cerrandoSesion = signal(false);

  protected readonly iconPerfil = personCircleOutline;
  protected readonly iconPuntos = starOutline;
  protected readonly iconSalir = logOutOutline;

  cerrarSesion(): void {
    this.cerrandoSesion.set(true);
    this.authService.logout().subscribe({
      complete: () => {
        this.cerrandoSesion.set(false);
        this.router.navigate(['/auth/login'], { replaceUrl: true });
      }
    });
  }
}
