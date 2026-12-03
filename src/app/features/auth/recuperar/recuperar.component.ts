import { Component, DestroyRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonInput, IonSpinner } from '@ionic/angular/standalone';
import {
  eyeOffOutline,
  eyeOutline,
  keypadOutline,
  lockClosedOutline,
  mailOutline,
  refreshOutline,
  sendOutline
} from 'ionicons/icons';

import { AuthService } from '../../../core/services/auth/auth.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { mensajeDeError } from '../../../core/utils/http-error';
import {
  camposIguales,
  codigoVerificacion,
  contrasenaSegura,
  mensajeContrasena,
  correoValido
} from '../../../core/utils/validadores';
import { MensajeAlertaComponent } from '../../../shared/components/mensaje-alerta/mensaje-alerta.component';
import { AuthCardComponent } from '../components/auth-card/auth-card.component';
import { CuentaRegresiva } from '../reenvio-codigo';

type PasoRecuperacion = 'email' | 'codigo';

/**
 * Recuperación de contraseña en dos pasos:
 * 1) pedir el código (POST /usuario/forgot-password),
 * 2) ingresar código + nueva contraseña (POST /usuario/reset-password).
 */
@Component({
  selector: 'app-recuperar',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IonContent,
    IonInput,
    IonIcon,
    IonButton,
    IonSpinner,
    AuthCardComponent,
    MensajeAlertaComponent
  ],
  templateUrl: './recuperar.component.html'
})
export class RecuperarComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);

  readonly paso = signal<PasoRecuperacion>('email');
  readonly cargando = signal(false);
  readonly mensajeError = signal<string | null>(null);
  readonly mensajeInfo = signal<string | null>(null);
  readonly verClave = signal(false);
  readonly cuentaRegresiva = new CuentaRegresiva(inject(DestroyRef));

  readonly emailForm = this.fb.group({
    email: ['', [Validators.required, correoValido]]
  });

  readonly resetForm = this.fb.group(
    {
      token: ['', [Validators.required, codigoVerificacion]],
      newPassword: ['', [Validators.required, contrasenaSegura]],
      confirmarPassword: ['', Validators.required]
    },
    { validators: camposIguales('newPassword', 'confirmarPassword') }
  );

  protected readonly mensajeContrasena = mensajeContrasena;
  protected readonly iconMail = mailOutline;
  protected readonly iconEnviar = sendOutline;
  protected readonly iconCodigo = keypadOutline;
  protected readonly iconLock = lockClosedOutline;
  protected readonly iconEye = eyeOutline;
  protected readonly iconEyeOff = eyeOffOutline;
  protected readonly iconReenviar = refreshOutline;

  get email(): string {
    return this.emailForm.controls.email.value.trim();
  }

  solicitarCodigo(): void {
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }
    if (this.cargando() || this.cuentaRegresiva.segundos() > 0) return;

    this.cargando.set(true);
    this.mensajeError.set(null);

    this.authService.solicitarCodigoRecuperacion(this.email).subscribe({
      next: (respuesta) => {
        this.cargando.set(false);
        // La API responde igual exista o no el correo (no revela cuentas).
        this.mensajeInfo.set(respuesta?.message || 'Si el correo está registrado, recibirás un código en breve.');
        this.paso.set('codigo');
        this.cuentaRegresiva.iniciar();
      },
      error: (err: unknown) => {
        this.cargando.set(false);
        this.mensajeError.set(mensajeDeError(err, 'No pudimos enviar el código.'));
      }
    });
  }

  restablecer(): void {
    if (this.resetForm.invalid || this.cargando()) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.cargando.set(true);
    this.mensajeError.set(null);
    const { token, newPassword } = this.resetForm.getRawValue();

    this.authService.resetearContrasena({ email: this.email, token: token.trim(), newPassword }).subscribe({
      next: (respuesta) => {
        this.cargando.set(false);
        this.notificacion.exito(respuesta?.message || 'Contraseña actualizada. Ya puedes iniciar sesión.');
        this.router.navigate(['/auth/login'], { queryParams: { email: this.email }, replaceUrl: true });
      },
      error: (err: unknown) => {
        this.cargando.set(false);
        this.mensajeError.set(mensajeDeError(err, 'No pudimos actualizar la contraseña.'));
      }
    });
  }

  cambiarCorreo(): void {
    this.paso.set('email');
    this.mensajeError.set(null);
    this.mensajeInfo.set(null);
    this.resetForm.reset();
  }
}
