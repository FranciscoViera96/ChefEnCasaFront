import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonTitle,
  IonToolbar,
  SegmentCustomEvent,
  ViewWillEnter
} from '@ionic/angular/standalone';
import { addOutline, alertCircleOutline, refreshOutline } from 'ionicons/icons';
import { forkJoin } from 'rxjs';

import { HistorialCalorias, RegistroPeso } from '../../../core/models';
import { DiarioService } from '../../../core/services/diario/diario.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { AuthStore } from '../../../core/store/auth.store';
import { PeriodoHistorial, promedioConRegistros, rangoHistorial } from '../../../core/utils/diario';
import { aFechaHoraLocal } from '../../../core/utils/fechas';
import { mensajeDeError } from '../../../core/utils/http-error';
import { LIMITES_SALUD } from '../../../core/utils/nutricion';
import { GraficoBarrasComponent, GraficoLineaComponent, LineaReferencia, formatearNumero } from '../../../shared/components/graficos';
import { diasEnMeta, dominioDeRango, marcasDeRango, puntosCalorias, puntosPeso } from './progreso.utils';

const PERIODOS: { valor: PeriodoHistorial; texto: string }[] = [
  { valor: 'semana', texto: 'Semana' },
  { valor: 'mes', texto: 'Mes' },
  { valor: 'anio', texto: 'Año' }
];

/** Calorías y peso en el tiempo: últimos 7 días, 30 días o 12 meses. */
@Component({
  selector: 'app-progreso',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonButton,
    IonIcon,
    IonContent,
    IonSpinner,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    GraficoBarrasComponent,
    GraficoLineaComponent
  ],
  templateUrl: './progreso.component.html'
})
export class ProgresoComponent implements ViewWillEnter {
  private readonly diarioService = inject(DiarioService);
  private readonly notificacion = inject(NotificacionService);
  private readonly authStore = inject(AuthStore);
  private readonly alertCtrl = inject(AlertController);
  private readonly router = inject(Router);

  readonly periodo = signal<PeriodoHistorial>('semana');
  readonly calorias = signal<HistorialCalorias | null>(null);
  readonly pesos = signal<RegistroPeso[]>([]);
  readonly cargando = signal(true);
  readonly mensajeError = signal<string | null>(null);

  readonly rango = computed(() => rangoHistorial(this.periodo()));
  readonly puntosCalorias = computed(() => {
    const h = this.calorias();
    return h ? puntosCalorias(h, this.periodo()) : [];
  });
  readonly referencias = computed<LineaReferencia[]>(() => {
    const h = this.calorias();
    if (!h) return [];
    const lineas: LineaReferencia[] = [{ valor: h.metaCalorias, etiqueta: 'Meta', fuerte: true }];
    if (h.caloriasMantencion !== h.metaCalorias) lineas.push({ valor: h.caloriasMantencion, etiqueta: 'Máximo' });
    return lineas;
  });
  readonly promedio = computed(() => promedioConRegistros(this.calorias()?.puntos ?? []));
  readonly enMeta = computed(() => {
    const h = this.calorias();
    return h && h.agrupacion === 'dia' ? diasEnMeta(h) : null;
  });
  readonly hayCalorias = computed(() => this.puntosCalorias().some((p) => p.valor !== null));

  readonly puntosPeso = computed(() => puntosPeso(this.pesos()));
  readonly dominioPeso = computed(() => dominioDeRango(this.rango()));
  readonly marcasPeso = computed(() => marcasDeRango(this.rango(), this.periodo()));
  readonly pesoActual = computed(() => this.pesos().at(-1)?.peso ?? null);
  /** Cambio entre el primer y el último registro del período (null con menos de dos registros). */
  readonly cambioPeso = computed(() => {
    const p = this.pesos();
    return p.length >= 2 ? Math.round((p[p.length - 1].peso - p[0].peso) * 10) / 10 : null;
  });

  protected readonly periodos = PERIODOS;
  protected readonly formatear = formatearNumero;
  protected readonly iconAgregar = addOutline;
  protected readonly iconAlerta = alertCircleOutline;
  protected readonly iconReintentar = refreshOutline;

  ionViewWillEnter(): void {
    this.cargar();
  }

  cambiarPeriodo(event: SegmentCustomEvent): void {
    const valor = event.detail.value as PeriodoHistorial;
    if (!valor || valor === this.periodo()) return;
    this.periodo.set(valor);
    this.cargar();
  }

  cargar(): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId) {
      this.mensajeError.set('Sesión inválida.');
      this.cargando.set(false);
      return;
    }

    if (!this.calorias()) this.cargando.set(true);
    this.mensajeError.set(null);
    const periodo = this.periodo();
    const { desde, hasta, agrupacion } = this.rango();

    forkJoin({
      calorias: this.diarioService.historialCalorias(usuarioId, desde, hasta, agrupacion),
      pesos: this.diarioService.historialPeso(usuarioId, desde, hasta)
    }).subscribe({
      next: ({ calorias, pesos }) => {
        if (periodo !== this.periodo()) return;
        this.calorias.set(calorias);
        this.pesos.set(pesos ?? []);
        this.cargando.set(false);
      },
      error: (err: unknown) => {
        console.error('Error al cargar el progreso', err);
        this.mensajeError.set(mensajeDeError(err, 'No pudimos cargar tu progreso.'));
        this.cargando.set(false);
      }
    });
  }

  async abrirRegistrarPeso(): Promise<void> {
    const alerta = await this.alertCtrl.create({
      header: 'Registrar peso',
      message: 'Tu peso de hoy, en kilos. También actualiza tu perfil y tus metas.',
      inputs: [
        {
          name: 'peso',
          type: 'number',
          placeholder: 'Ej.: 68,5',
          value: this.pesoActual() ?? undefined,
          min: LIMITES_SALUD.pesoMin,
          max: LIMITES_SALUD.pesoMax,
          attributes: { step: '0.1', inputmode: 'decimal' }
        }
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: (valores: { peso: string }) => {
            const peso = Number(String(valores.peso).replace(',', '.'));
            if (!Number.isFinite(peso) || peso < LIMITES_SALUD.pesoMin || peso > LIMITES_SALUD.pesoMax) {
              void this.notificacion.aviso(`El peso debe estar entre ${LIMITES_SALUD.pesoMin} y ${LIMITES_SALUD.pesoMax} kg.`);
              return false;
            }
            this.registrarPeso(peso);
            return true;
          }
        }
      ]
    });
    await alerta.present();
  }

  registrarPeso(peso: number): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId) return;

    this.diarioService.registrarPeso(usuarioId, Math.round(peso * 10) / 10, aFechaHoraLocal(new Date())).subscribe({
      next: () => {
        void this.notificacion.exito('Peso registrado. Tus metas se actualizaron.');
        this.cargar();
      },
      error: (err: unknown) => void this.notificacion.error(mensajeDeError(err, 'No pudimos registrar tu peso.'))
    });
  }

  abrirDiario(): void {
    this.router.navigate(['/tabs/perfil/diario']);
  }
}
