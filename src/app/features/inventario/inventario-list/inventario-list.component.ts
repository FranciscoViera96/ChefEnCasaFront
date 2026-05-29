import { Component, OnInit, inject } from '@angular/core';
import { ModalController } from '@ionic/angular';
import {
  addOutline,
  alertCircleOutline,
  calendarOutline,
  bagHandleOutline,
  refreshOutline
} from 'ionicons/icons';

import { AlmacenService, ItemAlmacen } from '../../../core/services/almacen/almacen.service';
import { AuthStore } from '../../../core/store/auth.store';
import { AgregarIngredienteComponent } from '../agregar-ingrediente/agregar-ingrediente.component';

@Component({
  selector: 'app-inventario-list',
  standalone: false,
  templateUrl: './inventario-list.component.html',
  styleUrls: ['./inventario-list.component.scss']
})
export class InventarioListComponent implements OnInit {
  private almacenService = inject(AlmacenService);
  private authStore = inject(AuthStore);
  private modalCtrl = inject(ModalController);

  items: ItemAlmacen[] = [];
  cargando: boolean = true;
  mensajeError: string | null = null;

  iconAdd = addOutline;
  iconAlert = alertCircleOutline;
  iconCalendar = calendarOutline;
  iconBag = bagHandleOutline;
  iconRefresh = refreshOutline;

  ngOnInit(): void {
    this.cargar();
  }

  cargar(event?: CustomEvent): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId) {
      this.mensajeError = 'Sesión inválida.';
      this.cargando = false;
      return;
    }

    this.cargando = true;
    this.mensajeError = null;

    this.almacenService.listarPorUsuario(usuarioId).subscribe({
      next: (data: ItemAlmacen[]) => {
        this.items = data ?? [];
        this.cargando = false;
        (event?.target as HTMLIonRefresherElement | undefined)?.complete();
      },
      error: (err: unknown) => {
        console.error('Error al cargar el almacén', err);
        this.mensajeError = 'No pudimos cargar tu despensa.';
        this.cargando = false;
        (event?.target as HTMLIonRefresherElement | undefined)?.complete();
      }
    });
  }

  async abrirAgregar(): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: AgregarIngredienteComponent
    });
    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data?.actualizado) {
      this.cargar();
    }
  }

  // Días restantes hasta la caducidad (negativo = vencido)
  diasRestantes(fecha: string | null): number | null {
    if (!fecha) return null;
    const ms = new Date(fecha).getTime() - Date.now();
    return Math.ceil(ms / (1000 * 60 * 60 * 24));
  }

  // Color del badge según urgencia
  colorCaducidad(fecha: string | null): string {
    const dias = this.diasRestantes(fecha);
    if (dias === null) return 'medium';
    if (dias < 0) return 'danger';
    if (dias <= 3) return 'warning';
    return 'success';
  }
}
