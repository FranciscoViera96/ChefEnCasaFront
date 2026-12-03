import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonCheckbox, IonContent, IonIcon, IonInput, IonSpinner } from '@ionic/angular/standalone';
import {
  callOutline,
  eyeOffOutline,
  eyeOutline,
  lockClosedOutline,
  mailOutline,
  personAddOutline,
  personOutline
} from 'ionicons/icons';

import { RegistroRequest } from '../../../core/models';
import { AuthService } from '../../../core/services/auth/auth.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { mensajeDeError } from '../../../core/utils/http-error';
import {
  LIMITES_USUARIO,
  camposIguales,
  contrasenaSegura,
  mensajeContrasena,
  correoValido
} from '../../../core/utils/validadores';
import { MensajeAlertaComponent } from '../../../shared/components/mensaje-alerta/mensaje-alerta.component';
import { AuthCardComponent } from '../components/auth-card/auth-card.component';

@Component({
  selector: 'app-registro',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IonContent,
    IonInput,
    IonIcon,
    IonButton,
    IonCheckbox,
    IonSpinner,
    AuthCardComponent,
    MensajeAlertaComponent
  ],
  templateUrl: './registro.component.html'
})
export class RegistroComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);

  readonly form = this.fb.group(
    {
      nombre: ['', [Validators.required, Validators.maxLength(LIMITES_USUARIO.nombre)]],
      email: ['', [Validators.required, correoValido, Validators.maxLength(LIMITES_USUARIO.email)]],
      telefonoPrefijo: ['+56', [Validators.maxLength(LIMITES_USUARIO.telefonoPrefijo), Validators.pattern(/^\+?\d{1,4}$/)]],
      telefonoNumero: ['', [Validators.maxLength(LIMITES_USUARIO.telefonoNumero), Validators.pattern(/^\d{6,15}$/)]],
      password: ['', [Validators.required, contrasenaSegura]],
      confirmarPassword: ['', Validators.required],
      policiesAccepted: [false, Validators.requiredTrue]
    },
    { validators: camposIguales('password', 'confirmarPassword') }
  );

  readonly cargando = signal(false);
  readonly mensajeError = signal<string | null>(null);
  readonly verClave = signal(false);

  protected readonly mensajeContrasena = mensajeContrasena;
  protected readonly iconPersona = personOutline;
  protected readonly iconMail = mailOutline;
  protected readonly iconTelefono = callOutline;
  protected readonly iconLock = lockClosedOutline;
  protected readonly iconEye = eyeOutline;
  protected readonly iconEyeOff = eyeOffOutline;
  protected readonly iconRegistro = personAddOutline;

  registrar(): void {
    if (this.form.invalid || this.cargando()) {
      this.form.markAllAsTouched();
      return;
    }

    this.cargando.set(true);
    this.mensajeError.set(null);

    const datos = this.construirRequest();
    this.authService.registrar(datos).subscribe({
      next: (respuesta) => {
        this.cargando.set(false);
        this.notificacion.exito(respuesta?.message || 'Cuenta creada. Revisa tu correo.');
        this.router.navigate(['/auth/verificacion'], { queryParams: { email: datos.email }, replaceUrl: true });
      },
      error: (err: unknown) => {
        this.cargando.set(false);
        this.mensajeError.set(mensajeDeError(err, 'No pudimos crear tu cuenta. Intenta de nuevo.'));
      }
    });
  }

  private construirRequest(): RegistroRequest {
    const valores = this.form.getRawValue();
    const numero = valores.telefonoNumero.trim();
    return {
      nombre: valores.nombre.trim(),
      email: valores.email.trim().toLowerCase(),
      password: valores.password,
      // El teléfono es opcional: sin número no se envía el prefijo.
      telefonoPrefijo: numero ? valores.telefonoPrefijo.trim() : null,
      telefonoNumero: numero || null,
      policiesAccepted: valores.policiesAccepted
    };
  }
}
