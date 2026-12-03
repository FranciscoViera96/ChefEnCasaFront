import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  AlertController,
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonProgressBar,
  IonSpinner,
  IonTitle,
  IonToolbar
} from '@ionic/angular/standalone';
import {
  arrowBackOutline,
  checkmarkCircleOutline,
  checkmarkDoneOutline,
  flameOutline,
  heart,
  heartOutline,
  leafOutline,
  listOutline,
  nutritionOutline,
  restaurantOutline,
  timeOutline
} from 'ionicons/icons';

import { RecetaDetalle } from '../../../core/models';
import { RecetaService } from '../../../core/services/receta/receta.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { IMAGEN_RECETA_POR_DEFECTO, dificultadReceta, etiquetaDieta } from '../receta.utils';
import { parsearInstrucciones } from './parsear-instrucciones';

@Component({
  selector: 'app-receta-detalle',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonButton,
    IonIcon,
    IonTitle,
    IonContent,
    IonSpinner,
    IonList,
    IonItem,
    IonLabel,
    IonProgressBar,
    IonCheckbox
  ],
  templateUrl: './receta-detalle.component.html',
  styleUrl: './receta-detalle.component.scss'
})
export class RecetaDetalleComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly recetaService = inject(RecetaService);
  private readonly alertCtrl = inject(AlertController);
  private readonly notificacion = inject(NotificacionService);

  readonly receta = signal<RecetaDetalle | null>(null);
  readonly cargando = signal(true);
  readonly mensajeError = signal<string | null>(null);
  readonly favorita = signal(false);
  readonly recetaCompletada = signal(false);

  /** Pasos obtenidos de `instrucciones` y su estado de check. */
  readonly pasos = signal<string[]>([]);
  readonly pasosCompletados = signal<boolean[]>([]);

  readonly totalPasos = computed(() => this.pasos().length);
  readonly pasosHechos = computed(() => this.pasosCompletados().filter(Boolean).length);
  readonly progreso = computed(() => (this.totalPasos() === 0 ? 0 : this.pasosHechos() / this.totalPasos()));
  readonly puedeCompletar = computed(
    () => this.totalPasos() > 0 && this.pasosHechos() === this.totalPasos() && !this.recetaCompletada()
  );
  readonly dificultad = computed(() => {
    const receta = this.receta();
    return receta ? dificultadReceta(receta.tiempoMinutos) : '';
  });
  readonly etiquetaDieta = computed(() => {
    const receta = this.receta();
    return receta ? etiquetaDieta(receta) : '';
  });

  protected readonly imagenPorDefecto = IMAGEN_RECETA_POR_DEFECTO;
  protected readonly iconBack = arrowBackOutline;
  protected readonly iconTime = timeOutline;
  protected readonly iconFlame = flameOutline;
  protected readonly iconPorciones = restaurantOutline;
  protected readonly iconVegano = leafOutline;
  protected readonly iconHeart = heart;
  protected readonly iconHeartOutline = heartOutline;
  protected readonly iconList = listOutline;
  protected readonly iconCheck = checkmarkCircleOutline;
  protected readonly iconDone = checkmarkDoneOutline;
  protected readonly iconNutrition = nutritionOutline;

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const id = Number(idParam);

    if (!idParam || !Number.isInteger(id) || id <= 0) {
      this.mensajeError.set('Receta inválida.');
      this.cargando.set(false);
      return;
    }

    this.cargarReceta(id);
  }

  cargarReceta(id: number): void {
    this.cargando.set(true);
    this.mensajeError.set(null);

    this.recetaService.obtenerPorId(id).subscribe({
      next: (data) => {
        const pasos = parsearInstrucciones(data.instrucciones);
        this.receta.set(data);
        this.pasos.set(pasos);
        this.pasosCompletados.set(pasos.map(() => false));
        this.cargando.set(false);
      },
      error: (err: unknown) => {
        console.error('Error al cargar el detalle de la receta', err);
        this.mensajeError.set('No pudimos cargar la receta. Intenta de nuevo.');
        this.cargando.set(false);
      }
    });
  }

  togglePaso(index: number): void {
    this.pasosCompletados.update((estado) => estado.map((hecho, i) => (i === index ? !hecho : hecho)));
  }

  async completarReceta(): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: '¿Receta completada?',
      message: 'Se descontarán los ingredientes de tu despensa.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Confirmar', handler: () => this.confirmarCompletado() }
      ]
    });
    await alert.present();
  }

  private async confirmarCompletado(): Promise<void> {
    // TODO (etapa 4): integrar con POST /Cocina/preparar, que descuenta
    // la despensa y suma puntos. Hoy solo cambia el estado local.
    this.recetaCompletada.set(true);
    await this.notificacion.exito('¡Receta completada! 🎉');
  }

  volver(): void {
    this.router.navigate(['/tabs/recetas']);
  }

  toggleFavorita(): void {
    // TODO: integrar con el endpoint de favoritos cuando exista.
    this.favorita.update((valor) => !valor);
  }
}
