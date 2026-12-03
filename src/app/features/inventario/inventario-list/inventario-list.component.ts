import { Component, OnInit, inject, signal } from '@angular/core';
import {
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ModalController,
  RefresherCustomEvent
} from '@ionic/angular/standalone';
import { addOutline, alertCircleOutline, bagHandleOutline, calendarOutline, refreshOutline } from 'ionicons/icons';

import { ItemAlmacen } from '../../../core/models';
import { AlmacenService } from '../../../core/services/almacen/almacen.service';
import { AuthStore } from '../../../core/store/auth.store';
import { diasRestantes } from '../../../core/utils/caducidad';
import { parsearFechaLocal } from '../../../core/utils/fechas';
import { mensajeDeError } from '../../../core/utils/http-error';
import { AgregarIngredienteComponent } from '../agregar-ingrediente/agregar-ingrediente.component';

@Component({
  selector: 'app-inventario-list',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    IonSpinner,
    IonBadge
  ],
  templateUrl: './inventario-list.component.html',
  styleUrl: './inventario-list.component.scss'
})
export class InventarioListComponent implements OnInit {
  private readonly almacenService = inject(AlmacenService);
  private readonly authStore = inject(AuthStore);
  private readonly modalCtrl = inject(ModalController);

  readonly items = signal<ItemAlmacen[]>([]);
  readonly cargando = signal(true);
  readonly mensajeError = signal<string | null>(null);

  protected readonly diasRestantes = diasRestantes;
  protected readonly iconAdd = addOutline;
  protected readonly iconAlert = alertCircleOutline;
  protected readonly iconCalendar = calendarOutline;
  protected readonly iconBag = bagHandleOutline;
  protected readonly iconRefresh = refreshOutline;

  ngOnInit(): void {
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

    this.cargando.set(true);
    this.mensajeError.set(null);

    this.almacenService.listarPorUsuario(usuarioId).subscribe({
      next: (data) => {
        this.items.set(data ?? []);
        this.cargando.set(false);
        event?.target.complete();
      },
      error: (err: unknown) => {
        console.error('Error al cargar el almacén', err);
        this.mensajeError.set(mensajeDeError(err, 'No pudimos cargar tu despensa.'));
        this.cargando.set(false);
        event?.target.complete();
      }
    });
  }

  async abrirAgregar(): Promise<void> {
    const modal = await this.modalCtrl.create({ component: AgregarIngredienteComponent });
    await modal.present();

    const { data } = await modal.onWillDismiss<{ actualizado: boolean }>();
    if (data?.actualizado) {
      this.cargar();
    }
  }

  /** Texto del badge de caducidad. */
  textoCaducidad(fecha: string | null): string {
    const dias = diasRestantes(fecha);
    if (dias === null) return '';
    if (dias < 0) return dias === -1 ? 'Venció ayer' : `Venció hace ${-dias} días`;
    if (dias === 0) return 'Vence hoy';
    if (dias === 1) return 'Vence mañana';
    return `Vence en ${dias} días`;
  }

  /** Fecha corta legible, p. ej. "7 dic". */
  fechaCorta(fecha: string | null): string {
    const local = parsearFechaLocal(fecha);
    return local ? local.toLocaleDateString('es-CL', { day: 'numeric', month: 'short' }) : '';
  }

  /** Color del badge según la urgencia de la caducidad. */
  colorCaducidad(fecha: string | null): string {
    const dias = diasRestantes(fecha);
    if (dias === null) return 'medium';
    if (dias < 0) return 'danger';
    if (dias <= 3) return 'warning';
    return 'success';
  }
}
