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
  alertCircleOutline,
  arrowBackOutline,
  bookOutline,
  cartOutline,
  checkmarkCircle,
  checkmarkCircleOutline,
  checkmarkDoneOutline,
  closeCircle,
  flameOutline,
  leafOutline,
  listOutline,
  nutritionOutline,
  restaurantOutline,
  timeOutline
} from 'ionicons/icons';

import { EvaluacionFaltantes, RecetaDetalle, ResultadoCocina, TipoComida } from '../../../core/models';
import { CocinaService } from '../../../core/services/cocina/cocina.service';
import { DiarioService } from '../../../core/services/diario/diario.service';
import { ListaCompraService } from '../../../core/services/lista-compra/lista-compra.service';
import { RecetaService } from '../../../core/services/receta/receta.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { AuthStore } from '../../../core/store/auth.store';
import { TIPOS_COMIDA, tipoComidaSugerido } from '../../../core/utils/diario';
import { aFechaHoraLocal } from '../../../core/utils/fechas';
import { mensajeDeError } from '../../../core/utils/http-error';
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
  private readonly cocinaService = inject(CocinaService);
  private readonly authStore = inject(AuthStore);
  private readonly alertCtrl = inject(AlertController);
  private readonly notificacion = inject(NotificacionService);
  private readonly listaCompraService = inject(ListaCompraService);
  private readonly diarioService = inject(DiarioService);

  /** Mientras se anota la receta en el diario. */
  readonly anotando = signal(false);
  protected readonly iconDiario = bookOutline;

  /** Mientras se envían los faltantes a la lista de compras. */
  readonly agregandoFaltantes = signal(false);
  protected readonly iconCarro = cartOutline;

  readonly receta = signal<RecetaDetalle | null>(null);
  readonly cargando = signal(true);
  readonly mensajeError = signal<string | null>(null);
  readonly recetaCompletada = signal(false);
  readonly cocinando = signal(false);

  /** Disponibilidad en la despensa (null mientras no se evalúa o si falló). */
  readonly evaluacion = signal<EvaluacionFaltantes | null>(null);
  readonly idsFaltantes = computed(() => new Set(this.evaluacion()?.faltantes.map((f) => f.ingredienteId) ?? []));

  /** Pasos obtenidos de `instrucciones` y su estado de check. */
  readonly pasos = signal<string[]>([]);
  readonly pasosCompletados = signal<boolean[]>([]);

  readonly totalPasos = computed(() => this.pasos().length);
  readonly pasosHechos = computed(() => this.pasosCompletados().filter(Boolean).length);
  readonly progreso = computed(() => (this.totalPasos() === 0 ? 0 : this.pasosHechos() / this.totalPasos()));
  readonly puedeCompletar = computed(
    () =>
      this.totalPasos() > 0 &&
      this.pasosHechos() === this.totalPasos() &&
      !this.recetaCompletada() &&
      !this.cocinando()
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
  protected readonly iconList = listOutline;
  protected readonly iconCheck = checkmarkCircleOutline;
  protected readonly iconDisponible = checkmarkCircle;
  protected readonly iconFalta = closeCircle;
  protected readonly iconAviso = alertCircleOutline;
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
        this.evaluarDespensa(id);
      },
      error: (err: unknown) => {
        console.error('Error al cargar el detalle de la receta', err);
        this.mensajeError.set('No pudimos cargar la receta. Intenta de nuevo.');
        this.cargando.set(false);
      }
    });
  }

  /** Consulta qué ingredientes faltan. Es informativo: si falla, la receta se muestra igual. */
  private evaluarDespensa(recetaId: number): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId) return;

    this.cocinaService.evaluarFaltantes(recetaId, usuarioId).subscribe({
      next: (evaluacion) => this.evaluacion.set(evaluacion),
      error: (err: unknown) => {
        console.warn('No se pudo evaluar la despensa', err);
        this.evaluacion.set(null);
      }
    });
  }

  /** Envía lo que falta (según la despensa) a la lista de compras. */
  agregarFaltantesALista(): void {
    const faltantes = this.evaluacion()?.faltantes ?? [];
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId || faltantes.length === 0 || this.agregandoFaltantes()) return;

    this.agregandoFaltantes.set(true);
    this.listaCompraService.agregarFaltantes(usuarioId, faltantes).subscribe({
      next: () => {
        this.agregandoFaltantes.set(false);
        void this.notificacion.conAccion('Agregamos lo que falta a tu lista.', 'Ver lista', () =>
          this.router.navigate(['/tabs/inventario/lista-compra'])
        );
      },
      error: (err: unknown) => {
        this.agregandoFaltantes.set(false);
        void this.notificacion.error(mensajeDeError(err, 'No pudimos actualizar tu lista de compras.'));
      }
    });
  }

  togglePaso(index: number): void {
    this.pasosCompletados.update((estado) => estado.map((hecho, i) => (i === index ? !hecho : hecho)));
  }

  async completarReceta(): Promise<void> {
    const faltan = this.evaluacion()?.faltantes.length ?? 0;
    const alert = await this.alertCtrl.create({
      header: '¿Receta completada?',
      message:
        faltan > 0
          ? `Según tu despensa te faltan ${faltan} ingrediente(s). Si continúas, la app intentará descontar lo que tengas.`
          : 'Se descontarán los ingredientes de tu despensa.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Confirmar', handler: () => this.cocinar() }
      ]
    });
    await alert.present();
  }

  /** POST /Cocina/preparar: descuenta la despensa y suma puntos. */
  private cocinar(): void {
    const receta = this.receta();
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!receta || !usuarioId) return;

    this.cocinando.set(true);
    this.cocinaService.preparar({ usuarioId, recetaId: receta.recetaId }).subscribe({
      next: (resultado) => {
        this.cocinando.set(false);
        this.recetaCompletada.set(true);
        this.sumarPuntos(resultado);
        this.mostrarResultado(resultado);
        this.evaluarDespensa(receta.recetaId);
      },
      error: (err: unknown) => {
        this.cocinando.set(false);
        // Ej.: "Stock insuficiente de 'huevo'. Requieres 150g y tienes 50g."
        this.notificacion.error(mensajeDeError(err, 'No pudimos registrar la receta. Intenta de nuevo.'));
      }
    });
  }

  /** Pregunta en qué comida se comió y anota 1 porción (la API calcula calorías y macros). */
  async anotarEnDiario(): Promise<void> {
    const sugerido = tipoComidaSugerido();
    const alerta = await this.alertCtrl.create({
      header: 'Anotar en mi diario',
      subHeader: '1 porción',
      inputs: TIPOS_COMIDA.map((tipo) => ({ type: 'radio' as const, label: tipo, value: tipo, checked: tipo === sugerido })),
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Anotar', handler: (tipo: TipoComida) => this.registrarEnDiario(tipo) }
      ]
    });
    await alerta.present();
  }

  registrarEnDiario(tipoComida: TipoComida): void {
    const receta = this.receta();
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!receta || !usuarioId || this.anotando()) return;

    this.anotando.set(true);
    this.diarioService
      .registrarConsumo(usuarioId, { tipoComida, recetaId: receta.recetaId, porciones: 1, fechaLocal: aFechaHoraLocal(new Date()) })
      .subscribe({
        next: (r) => {
          this.anotando.set(false);
          void this.notificacion.conAccion(`Anotamos ${r.calorias} kcal en tu ${tipoComida.toLowerCase()}.`, 'Ver diario', () =>
            this.router.navigate(['/tabs/perfil/diario'])
          );
        },
        error: (err: unknown) => {
          this.anotando.set(false);
          void this.notificacion.error(mensajeDeError(err, 'No pudimos anotar la receta en tu diario.'));
        }
      });
  }

  private sumarPuntos(resultado: ResultadoCocina): void {
    const puntos = this.authStore.usuario()?.puntos ?? 0;
    this.authStore.actualizarDatos({ puntos: puntos + resultado.puntosObtenidos });
  }

  private async mostrarResultado(resultado: ResultadoCocina): Promise<void> {
    const consumo = resultado.resumenInventario
      .map((d) => `• ${d.ingrediente}: −${d.cantidadRequeridaGramos} g (quedan ${d.stockRestanteGramos} g)`)
      .join('\n');

    const alert = await this.alertCtrl.create({
      header: '¡Receta completada! 🎉',
      subHeader: `+${resultado.puntosObtenidos} puntos`,
      message: [resultado.mensaje, consumo].filter(Boolean).join('\n\n'),
      cssClass: 'alerta-multilinea',
      buttons: [
        { text: 'Listo', role: 'cancel' },
        { text: 'Anotar en mi diario', handler: () => void this.anotarEnDiario() }
      ]
    });
    await alert.present();
  }

  volver(): void {
    this.router.navigate(['/tabs/recetas']);
  }
}
