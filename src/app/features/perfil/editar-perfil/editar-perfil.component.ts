import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonNote,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ModalController
} from '@ionic/angular/standalone';
import { closeOutline, saveOutline } from 'ionicons/icons';

import { UsuarioService } from '../../../core/services/usuario/usuario.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { AuthStore } from '../../../core/store/auth.store';
import { mensajeDeError } from '../../../core/utils/http-error';
import { LIMITES_USUARIO } from '../../../core/utils/validadores';

export interface ResultadoEditarPerfil {
  actualizado: boolean;
}

/** Modal para editar nombre y teléfono (PUT /usuario/editar). */
@Component({
  selector: 'app-editar-perfil',
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonContent,
    IonInput,
    IonNote,
    IonSpinner
  ],
  templateUrl: './editar-perfil.component.html'
})
export class EditarPerfilComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly usuarioService = inject(UsuarioService);
  private readonly authStore = inject(AuthStore);
  private readonly notificacion = inject(NotificacionService);
  private readonly modalCtrl = inject(ModalController);

  /** Lo entrega la pantalla de perfil vía componentProps. */
  @Input() nombreActual = '';

  readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(LIMITES_USUARIO.nombre)]],
    telefonoPrefijo: ['+56', [Validators.maxLength(LIMITES_USUARIO.telefonoPrefijo), Validators.pattern(/^\+?\d{1,4}$/)]],
    telefonoNumero: ['', [Validators.maxLength(LIMITES_USUARIO.telefonoNumero), Validators.pattern(/^\d{6,15}$/)]]
  });

  readonly guardando = signal(false);

  protected readonly iconCerrar = closeOutline;
  protected readonly iconGuardar = saveOutline;

  ngOnInit(): void {
    this.form.controls.nombre.setValue(this.nombreActual);
  }

  guardar(): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId || this.form.invalid || this.guardando()) {
      this.form.markAllAsTouched();
      return;
    }

    const { nombre, telefonoPrefijo, telefonoNumero } = this.form.getRawValue();
    const numero = telefonoNumero.trim();

    this.guardando.set(true);
    this.usuarioService
      .editarPerfil({
        usuarioId,
        nombre: nombre.trim(),
        telefonoPrefijo: numero ? telefonoPrefijo.trim() : null,
        telefonoNumero: numero || null
      })
      .subscribe({
        next: (respuesta) => {
          this.guardando.set(false);
          this.authStore.actualizarDatos({ nombre: nombre.trim() });
          this.notificacion.exito(respuesta?.message || 'Datos actualizados.');
          this.cerrar(true);
        },
        error: (err: unknown) => {
          this.guardando.set(false);
          this.notificacion.error(mensajeDeError(err, 'No pudimos guardar los cambios.'));
        }
      });
  }

  cerrar(actualizado = false): void {
    const resultado: ResultadoEditarPerfil = { actualizado };
    this.modalCtrl.dismiss(resultado);
  }
}
