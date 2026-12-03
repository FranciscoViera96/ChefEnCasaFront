import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonInput, IonSpinner } from '@ionic/angular/standalone';
import { eyeOffOutline, eyeOutline, lockClosedOutline, logInOutline, mailOutline } from 'ionicons/icons';

import { AuthService } from '../../../core/services/auth/auth.service';
import { mensajeDeError } from '../../../core/utils/http-error';
import { correoValido } from '../../../core/utils/validadores';
import { MensajeAlertaComponent } from '../../../shared/components/mensaje-alerta/mensaje-alerta.component';
import { AuthCardComponent } from '../components/auth-card/auth-card.component';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IonContent,
    IonIcon,
    IonInput,
    IonButton,
    IonSpinner,
    AuthCardComponent,
    MensajeAlertaComponent
  ],
  templateUrl: './login.component.html'
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly loginForm = this.fb.group({
    email: ['', [Validators.required, correoValido]],
    password: ['', Validators.required]
  });

  readonly cargando = signal(false);
  readonly mensajeError = signal<string | null>(null);
  readonly verClave = signal(false);

  protected readonly iconMail = mailOutline;
  protected readonly iconLock = lockClosedOutline;
  protected readonly iconEye = eyeOutline;
  protected readonly iconEyeOff = eyeOffOutline;
  protected readonly iconLogin = logInOutline;

  ngOnInit(): void {
    // Tras registrarse, verificar o recuperar la contraseña llegamos con ?email=
    const email = this.route.snapshot.queryParamMap.get('email');
    if (email) {
      this.loginForm.controls.email.setValue(email);
    }
  }

  iniciarSesion(): void {
    if (this.loginForm.invalid || this.cargando()) return;

    this.cargando.set(true);
    this.mensajeError.set(null);
    const { password } = this.loginForm.getRawValue();
    const email = this.loginForm.controls.email.value.trim();

    this.authService.login({ email, password }).subscribe({
      next: () => {
        this.cargando.set(false);
        this.router.navigate(['/tabs/recetas'], { replaceUrl: true });
      },
      error: (err: unknown) => {
        this.cargando.set(false);

        if (err instanceof HttpErrorResponse && err.status === 403) {
          // Cuenta sin verificar: llevamos al usuario a ingresar su código.
          this.router.navigate(['/auth/verificacion'], { queryParams: { email, pendiente: 1 } });
          return;
        }

        this.mensajeError.set(mensajeDeError(err, 'Credenciales inválidas o servidor desconectado.'));
      }
    });
  }
}
