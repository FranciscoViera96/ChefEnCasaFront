import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonInput, IonSpinner } from '@ionic/angular/standalone';
import { keypadOutline, mailOutline, refreshOutline, shieldCheckmarkOutline } from 'ionicons/icons';

import { AuthService } from '../../../core/services/auth/auth.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { mensajeDeError } from '../../../core/utils/http-error';
import { codigoVerificacion, correoValido } from '../../../core/utils/validadores';
import { MensajeAlertaComponent } from '../../../shared/components/mensaje-alerta/mensaje-alerta.component';
import { AuthCardComponent } from '../components/auth-card/auth-card.component';
import { CuentaRegresiva } from '../reenvio-codigo';

/** Activa la cuenta con el código de 6 dígitos enviado por correo (expira en 15 minutos). */
@Component({
  selector: 'app-verificacion',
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
  templateUrl: './verificacion.component.html'
})
export class VerificacionComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly form = this.fb.group({
    email: ['', [Validators.required, correoValido]],
    token: ['', [Validators.required, codigoVerificacion]]
  });

  readonly verificando = signal(false);
  readonly reenviando = signal(false);
  readonly mensajeError = signal<string | null>(null);
  readonly mensajeInfo = signal<string | null>(null);
  readonly cuentaRegresiva = new CuentaRegresiva(inject(DestroyRef));

  protected readonly iconMail = mailOutline;
  protected readonly iconCodigo = keypadOutline;
  protected readonly iconVerificar = shieldCheckmarkOutline;
  protected readonly iconReenviar = refreshOutline;

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const email = params.get('email');
    if (email) {
      this.form.controls.email.setValue(email);
    }

    // Venimos de un login rechazado porque la cuenta no está verificada.
    if (params.get('pendiente')) {
      this.mensajeInfo.set('Tu cuenta aún no está verificada. Ingresa el código que te enviamos o pide uno nuevo.');
    }
  }

  verificar(): void {
    if (this.form.invalid || this.verificando()) {
      this.form.markAllAsTouched();
      return;
    }

    this.verificando.set(true);
    this.mensajeError.set(null);
    const { email, token } = this.form.getRawValue();

    this.authService.verificarCuenta({ email: email.trim(), token: token.trim() }).subscribe({
      next: (respuesta) => {
        this.verificando.set(false);
        this.notificacion.exito(respuesta?.message || 'Cuenta activada. Ya puedes iniciar sesión.');
        this.router.navigate(['/auth/login'], { queryParams: { email: email.trim() }, replaceUrl: true });
      },
      error: (err: unknown) => {
        this.verificando.set(false);
        this.mensajeError.set(mensajeDeError(err, 'No pudimos verificar el código.'));
      }
    });
  }

  reenviarCodigo(): void {
    const email = this.form.controls.email;
    if (email.invalid) {
      email.markAsTouched();
      this.mensajeError.set('Ingresa tu correo para enviarte un código nuevo.');
      return;
    }
    if (this.reenviando() || this.cuentaRegresiva.segundos() > 0) return;

    this.reenviando.set(true);
    this.mensajeError.set(null);

    this.authService.reenviarCodigo(email.value.trim()).subscribe({
      next: (respuesta) => {
        this.reenviando.set(false);
        this.mensajeInfo.set(respuesta?.message || 'Te enviamos un código nuevo.');
        this.cuentaRegresiva.iniciar();
      },
      error: (err: unknown) => {
        this.reenviando.set(false);
        this.mensajeError.set(mensajeDeError(err, 'No pudimos reenviar el código.'));
      }
    });
  }
}
