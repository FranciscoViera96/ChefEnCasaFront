import { Component, Input, inject, signal } from '@angular/core';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ModalController
} from '@ionic/angular/standalone';
import { closeOutline } from 'ionicons/icons';

import { RecetaDetalle, TipoComida } from '../../../../core/models';
import { DiarioService } from '../../../../core/services/diario/diario.service';
import { NotificacionService } from '../../../../core/services/ui/notificacion.service';
import { AuthStore } from '../../../../core/store/auth.store';
import { OpcionPorciones, TIPOS_COMIDA, opcionesPorciones, tipoComidaSugerido } from '../../../../core/utils/diario';
import { aFechaHoraLocal } from '../../../../core/utils/fechas';
import { mensajeDeError } from '../../../../core/utils/http-error';

export type RecetaParaPorciones = Pick<RecetaDetalle, 'recetaId' | 'titulo' | 'porciones' | 'calorias'>;

/** Lo que devuelve el modal al cerrarse. */
export interface ResultadoPorciones {
  registrado: boolean;
  porciones?: number;
  calorias?: number;
  tipoComida?: TipoComida;
}

/**
 * "¿Cuántas porciones comiste?": se responde con un toque (0, 1, 2, 3, Todo).
 * 0 significa que se cocinó pero no se comió: no se anota nada.
 */
@Component({
  selector: 'app-porciones-consumidas',
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonSpinner],
  templateUrl: './porciones-consumidas.component.html'
})
export class PorcionesConsumidasComponent {
  private readonly modalCtrl = inject(ModalController);
  private readonly diarioService = inject(DiarioService);
  private readonly authStore = inject(AuthStore);
  private readonly notificacion = inject(NotificacionService);

  // @Input simple (no signal input): Ionic asigna componentProps directo sobre la instancia.
  @Input() receta!: RecetaParaPorciones;
  /** Tras cocinar se ofrece el 0; al anotar desde la receta no tiene sentido. */
  @Input() despuesDeCocinar = false;

  readonly tipos = TIPOS_COMIDA;
  readonly tipoComida = signal<TipoComida>(tipoComidaSugerido());
  /** Porciones del botón que se está guardando (para mostrar el spinner ahí). */
  readonly guardando = signal<number | null>(null);
  protected readonly iconCerrar = closeOutline;

  get opciones(): OpcionPorciones[] {
    return opcionesPorciones(this.receta?.porciones, this.despuesDeCocinar);
  }

  /** Calorías aproximadas de una opción (la receta trae calorías por porción). */
  caloriasDe(opcion: OpcionPorciones): number | null {
    const porPorcion = this.receta?.calorias ?? 0;
    return opcion.porciones > 0 && porPorcion > 0 ? Math.round(porPorcion * opcion.porciones) : null;
  }

  /** Texto para lectores de pantalla (el botón muestra número y kcal en dos líneas). */
  etiquetaAccesible(opcion: OpcionPorciones): string {
    if (opcion.porciones === 0) return 'Cero porciones, no comí';
    const cantidad = opcion.etiqueta.startsWith('Todo')
      ? `Toda la receta, ${opcion.porciones} ${opcion.porciones === 1 ? 'porción' : 'porciones'}`
      : `${opcion.porciones} ${opcion.porciones === 1 ? 'porción' : 'porciones'}`;
    const kcal = this.caloriasDe(opcion);
    return kcal === null ? cantidad : `${cantidad}, unas ${kcal} kcal`;
  }

  elegir(opcion: OpcionPorciones): void {
    if (this.guardando() !== null) return;
    if (opcion.porciones <= 0) {
      void this.cerrar({ registrado: false, porciones: 0 });
      return;
    }

    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId || !this.receta) return;

    const tipoComida = this.tipoComida();
    this.guardando.set(opcion.porciones);
    this.diarioService
      .registrarConsumo(usuarioId, {
        tipoComida,
        recetaId: this.receta.recetaId,
        porciones: opcion.porciones,
        fechaLocal: aFechaHoraLocal(new Date())
      })
      .subscribe({
        next: (r) => {
          this.guardando.set(null);
          void this.cerrar({ registrado: true, porciones: opcion.porciones, calorias: r.calorias, tipoComida });
        },
        error: (err: unknown) => {
          this.guardando.set(null);
          void this.notificacion.error(mensajeDeError(err, 'No pudimos anotar la receta en tu diario.'));
        }
      });
  }

  cerrar(resultado: ResultadoPorciones = { registrado: false }): Promise<boolean> {
    return this.modalCtrl.dismiss(resultado);
  }
}
