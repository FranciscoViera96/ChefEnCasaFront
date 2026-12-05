import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ModalController,
  RefresherCustomEvent,
  ViewWillEnter
} from '@ionic/angular/standalone';
import {
  addOutline,
  alertCircleOutline,
  chevronBackOutline,
  chevronForwardOutline,
  refreshOutline,
  restaurantOutline,
  statsChartOutline,
  trashOutline
} from 'ionicons/icons';
import { forkJoin } from 'rxjs';

import { Consumo, ResumenDiario } from '../../../core/models';
import { DiarioService } from '../../../core/services/diario/diario.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { AuthStore } from '../../../core/store/auth.store';
import { agruparPorTipo, nombreConsumo, resumirCalorias } from '../../../core/utils/diario';
import { aFechaLocal, diasEntre, parsearFechaLocal, sumarDias } from '../../../core/utils/fechas';
import { mensajeDeError } from '../../../core/utils/http-error';
import { RegistrarComidaComponent } from './registrar-comida/registrar-comida.component';

interface BarraMacro {
  nombre: string;
  total: number;
  objetivo: number;
  porcentaje: number;
}

/** Panel del día: calorías frente a la meta y al máximo, macros y comidas registradas. */
@Component({
  selector: 'app-diario',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonButton,
    IonIcon,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    IonSpinner,
    IonFab,
    IonFabButton
  ],
  templateUrl: './diario.component.html'
})
export class DiarioComponent implements ViewWillEnter {
  private readonly diarioService = inject(DiarioService);
  private readonly notificacion = inject(NotificacionService);
  private readonly authStore = inject(AuthStore);
  private readonly modalCtrl = inject(ModalController);
  private readonly alertCtrl = inject(AlertController);
  private readonly router = inject(Router);

  /** Día mostrado, `YYYY-MM-DD` local. */
  readonly dia = signal(aFechaLocal(new Date()));
  readonly resumen = signal<ResumenDiario | null>(null);
  readonly consumos = signal<Consumo[]>([]);
  readonly cargando = signal(true);
  readonly mensajeError = signal<string | null>(null);

  readonly esHoy = computed(() => this.dia() === aFechaLocal(new Date()));
  readonly tituloDia = computed(() => {
    const fecha = parsearFechaLocal(this.dia());
    if (!fecha) return '';
    const diferencia = diasEntre(new Date(), fecha);
    if (diferencia === 0) return 'Hoy';
    if (diferencia === -1) return 'Ayer';
    const texto = fecha.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  });
  readonly calorias = computed(() => {
    const r = this.resumen();
    return r ? resumirCalorias(r.totalCalorias, r.metaCalorias, r.caloriasMantencion) : null;
  });
  readonly macros = computed<BarraMacro[]>(() => {
    const r = this.resumen();
    if (!r) return [];
    const barra = (nombre: string, total: number, objetivo: number): BarraMacro => ({
      nombre,
      total: Math.round(total),
      objetivo,
      porcentaje: objetivo > 0 ? Math.min(100, Math.round((total / objetivo) * 100)) : 0
    });
    return [
      barra('Proteínas', r.totalProteinas, r.objetivoProteinas),
      barra('Carbohidratos', r.totalCarbohidratos, r.objetivoCarbohidratos),
      barra('Grasas', r.totalGrasas, r.objetivoGrasas)
    ];
  });
  readonly grupos = computed(() => agruparPorTipo(this.consumos()));

  protected readonly nombreConsumo = nombreConsumo;
  protected readonly iconAgregar = addOutline;
  protected readonly iconAlerta = alertCircleOutline;
  protected readonly iconAnterior = chevronBackOutline;
  protected readonly iconSiguiente = chevronForwardOutline;
  protected readonly iconReintentar = refreshOutline;
  protected readonly iconComida = restaurantOutline;
  protected readonly iconProgreso = statsChartOutline;
  protected readonly iconEliminar = trashOutline;

  ionViewWillEnter(): void {
    this.cargar();
  }

  cambiarDia(delta: number): void {
    const fecha = parsearFechaLocal(this.dia());
    if (!fecha) return;
    const nuevo = sumarDias(fecha, delta);
    if (diasEntre(new Date(), nuevo) > 0) return; // no se registran días futuros
    this.dia.set(aFechaLocal(nuevo));
    this.cargar();
  }

  cargar(event?: RefresherCustomEvent): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId) {
      this.mensajeError.set('Sesión inválida.');
      this.cargando.set(false);
      event?.target.complete();
      return;
    }

    if (!this.resumen()) this.cargando.set(true);
    this.mensajeError.set(null);
    const dia = this.dia();

    forkJoin({
      resumen: this.diarioService.resumenDiario(usuarioId, dia),
      consumos: this.diarioService.listarConsumos(usuarioId, dia)
    }).subscribe({
      next: ({ resumen, consumos }) => {
        if (dia !== this.dia()) return; // el usuario ya cambió de día
        this.resumen.set(resumen);
        this.consumos.set(consumos ?? []);
        this.cargando.set(false);
        event?.target.complete();
      },
      error: (err: unknown) => {
        console.error('Error al cargar el diario', err);
        this.mensajeError.set(mensajeDeError(err, 'No pudimos cargar tu diario.'));
        this.cargando.set(false);
        event?.target.complete();
      }
    });
  }

  async abrirRegistrar(): Promise<void> {
    const modal = await this.modalCtrl.create({ component: RegistrarComidaComponent, componentProps: { dia: this.dia() } });
    await modal.present();
    const { data } = await modal.onWillDismiss<{ registrado: boolean }>();
    if (data?.registrado) {
      void this.notificacion.exito('Comida registrada.');
      this.cargar();
    }
  }

  async confirmarEliminar(consumo: Consumo): Promise<void> {
    const alerta = await this.alertCtrl.create({
      header: '¿Quitar del diario?',
      message: `${nombreConsumo(consumo)} (${consumo.calorias} kcal)`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Quitar', role: 'destructive', handler: () => this.eliminar(consumo) }
      ]
    });
    await alerta.present();
  }

  eliminar(consumo: Consumo): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId) return;

    const antes = this.consumos();
    this.consumos.set(antes.filter((c) => c.consumoId !== consumo.consumoId));
    this.diarioService.eliminarConsumo(usuarioId, consumo.consumoId).subscribe({
      next: () => this.cargar(), // recalcula los totales
      error: (err: unknown) => {
        this.consumos.set(antes);
        void this.notificacion.error(mensajeDeError(err, 'No pudimos quitar la comida.'));
      }
    });
  }

  abrirProgreso(): void {
    this.router.navigate(['/tabs/perfil/progreso']);
  }

  abrirSalud(): void {
    this.router.navigate(['/tabs/perfil/salud']);
  }

  abrirRecetas(): void {
    this.router.navigate(['/tabs/recetas']);
  }
}
