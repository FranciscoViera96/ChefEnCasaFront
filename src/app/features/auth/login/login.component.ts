import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonIcon,
  IonInput,
  IonSpinner
} from '@ionic/angular/standalone';
import { alertCircle, eyeOffOutline, eyeOutline, lockClosedOutline, logInOutline, personCircleOutline } from 'ionicons/icons';

import { AuthService } from '../../../core/services/auth/auth.service';
import { mensajeDeError } from '../../../core/utils/http-error';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonIcon,
    IonInput,
    IonButton,
    IonSpinner
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  readonly cargando = signal(false);
  readonly mensajeError = signal<string | null>(null);
  readonly verClave = signal(false);

  protected readonly iconPerson = personCircleOutline;
  protected readonly iconLock = lockClosedOutline;
  protected readonly iconEye = eyeOutline;
  protected readonly iconEyeOff = eyeOffOutline;
  protected readonly iconLogin = logInOutline;
  protected readonly iconAlert = alertCircle;

  iniciarSesion(): void {
    if (this.loginForm.invalid || this.cargando()) return;

    this.cargando.set(true);
    this.mensajeError.set(null);

    this.authService.login(this.loginForm.getRawValue()).subscribe({
      next: () => {
        this.cargando.set(false);
        this.router.navigate(['/tabs/recetas'], { replaceUrl: true });
      },
      error: (err: unknown) => {
        this.cargando.set(false);

        if (err instanceof HttpErrorResponse && err.status === 403) {
          // Cuenta sin verificar.
          // TODO (etapa 3): navegar a /auth/verificacion con el correo.
          this.mensajeError.set(mensajeDeError(err, 'Debes verificar tu correo antes de ingresar.'));
          return;
        }

        this.mensajeError.set(mensajeDeError(err, 'Credenciales inválidas o servidor desconectado.'));
      }
    });
  }
}
