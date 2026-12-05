import { Component, Input, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ModalController
} from '@ionic/angular/standalone';
import { closeOutline } from 'ionicons/icons';

import { TipoComida } from '../../../../core/models';
import { DiarioService } from '../../../../core/services/diario/diario.service';
import { NotificacionService } from '../../../../core/services/ui/notificacion.service';
import { AuthStore } from '../../../../core/store/auth.store';
import { TIPOS_COMIDA, fechaLocalParaComida, tipoComidaSugerido } from '../../../../core/utils/diario';
import { aFechaLocal } from '../../../../core/utils/fechas';
import { mensajeDeError } from '../../../../core/utils/http-error';

const MAX_CALORIAS = 10000;
const MAX_MACRO = 1000;

/** Modal para anotar a mano algo que se comió (fuera de las recetas de la app). */
@Component({
  selector: 'app-registrar-comida',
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
    IonSpinner
  ],
  templateUrl: './registrar-comida.component.html'
})
export class RegistrarComidaComponent {
  private readonly fb = inject(FormBuilder);
  private readonly modalCtrl = inject(ModalController);
  private readonly diarioService = inject(DiarioService);
  private readonly notificacion = inject(NotificacionService);
  private readonly authStore = inject(AuthStore);

  /**
   * Día del diario (`YYYY-MM-DD`), lo pasa quien abre el modal en `componentProps`.
   * Es un `@Input()` común y no un `input()` de signal: Ionic asigna las props
   * directamente sobre la instancia, lo que reemplazaría la función del signal.
   */
  @Input() dia = aFechaLocal(new Date());

  readonly guardando = signal(false);
  protected readonly tipos = TIPOS_COMIDA;
  protected readonly maxCalorias = MAX_CALORIAS;
  protected readonly maxMacro = MAX_MACRO;
  protected readonly iconCerrar = closeOutline;

  readonly form = this.fb.nonNullable.group({
    tipoComida: this.fb.nonNullable.control<TipoComida>(tipoComidaSugerido()),
    descripcion: ['', [Validators.required, Validators.maxLength(200)]],
    calorias: this.fb.control<number | null>(null, [Validators.required, Validators.min(0), Validators.max(MAX_CALORIAS)]),
    proteinas: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(MAX_MACRO)]),
    carbohidratos: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(MAX_MACRO)]),
    grasas: this.fb.control<number | null>(null, [Validators.min(0), Validators.max(MAX_MACRO)])
  });

  cerrar(registrado: boolean): void {
    void this.modalCtrl.dismiss({ registrado });
  }

  guardar(): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (this.form.invalid || !usuarioId || this.guardando()) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    this.guardando.set(true);
    this.diarioService
      .registrarConsumo(usuarioId, {
        tipoComida: v.tipoComida,
        descripcionManual: v.descripcion.trim(),
        calorias: Math.round(Number(v.calorias)),
        proteinas: Number(v.proteinas ?? 0),
        carbohidratos: Number(v.carbohidratos ?? 0),
        grasas: Number(v.grasas ?? 0),
        fechaLocal: fechaLocalParaComida(this.dia, v.tipoComida)
      })
      .subscribe({
        next: () => {
          this.guardando.set(false);
          this.cerrar(true);
        },
        error: (err: unknown) => {
          this.guardando.set(false);
          void this.notificacion.error(mensajeDeError(err, 'No pudimos registrar la comida.'));
        }
      });
  }
}
