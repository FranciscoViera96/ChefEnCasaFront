import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  ActionSheetController,
  AlertController,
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
  RefresherCustomEvent,
  ViewWillEnter
} from '@ionic/angular/standalone';
import {
  addOutline,
  alertCircleOutline,
  bagHandleOutline,
  calendarOutline,
  cartOutline,
  createOutline,
  ellipsisVertical,
  refreshOutline,
  trashOutline
} from 'ionicons/icons';

import { EditarLoteRequest, ItemAlmacen } from '../../../core/models';
import { AlmacenService } from '../../../core/services/almacen/almacen.service';
import { RecordatoriosService } from '../../../core/services/plataforma/recordatorios.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { AuthStore } from '../../../core/store/auth.store';
import { diasRestantes } from '../../../core/utils/caducidad';
import { aFechaLocal, parsearFechaLocal } from '../../../core/utils/fechas';
import { mensajeDeError } from '../../../core/utils/http-error';
import { formatearCantidad } from '../../../core/utils/unidades';
import { AgregarIngredienteComponent } from '../agregar-ingrediente/agregar-ingrediente.component';
import { DIAS_POR_VENCER, seccionarDespensa, validarEdicionLote } from '../inventario.utils';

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
    IonBadge,
    NgTemplateOutlet
  ],
  templateUrl: './inventario-list.component.html',
  styleUrl: './inventario-list.component.scss'
})
export class InventarioListComponent implements ViewWillEnter {
  private readonly almacenService = inject(AlmacenService);
  private readonly authStore = inject(AuthStore);
  private readonly modalCtrl = inject(ModalController);
  private readonly actionSheetCtrl = inject(ActionSheetController);
  private readonly alertCtrl = inject(AlertController);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);
  private readonly recordatorios = inject(RecordatoriosService);

  readonly items = signal<ItemAlmacen[]>([]);
  readonly cargando = signal(true);
  readonly mensajeError = signal<string | null>(null);
  readonly secciones = computed(() => seccionarDespensa(this.items()));

  protected readonly diasRestantes = diasRestantes;
  protected readonly iconAdd = addOutline;
  protected readonly iconAlert = alertCircleOutline;
  protected readonly iconCalendar = calendarOutline;
  protected readonly iconBag = bagHandleOutline;
  protected readonly iconRefresh = refreshOutline;
  protected readonly iconCarro = cartOutline;
  protected readonly iconMas = ellipsisVertical;
  protected readonly formatearCantidad = formatearCantidad;

  /** La despensa cambia al cocinar o al pasar compras: se recarga cada vez que se entra. */
  ionViewWillEnter(): void {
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

    // Las recargas no vacían la pantalla: solo la primera carga muestra el spinner.
    if (this.items().length === 0) this.cargando.set(true);
    this.mensajeError.set(null);

    this.almacenService.listarPorUsuario(usuarioId).subscribe({
      next: (data) => {
        this.items.set(data ?? []);
        this.cargando.set(false);
        // Cada vez que se ve la despensa los avisos de vencimiento quedan al día.
        void this.recordatorios.programar(data ?? []);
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
    if (dias <= DIAS_POR_VENCER) return 'warning';
    return 'success';
  }

  abrirLista(): void {
    this.router.navigate(['/tabs/inventario/lista-compra']);
  }

  async abrirOpciones(item: ItemAlmacen): Promise<void> {
    const hoja = await this.actionSheetCtrl.create({
      header: item.nombreIngrediente,
      buttons: [
        { text: 'Editar cantidad o fecha', icon: createOutline, handler: () => void this.editar(item) },
        { text: 'Eliminar', role: 'destructive', icon: trashOutline, handler: () => void this.confirmarEliminar(item) },
        { text: 'Cancelar', role: 'cancel' }
      ]
    });
    await hoja.present();
  }

  async editar(item: ItemAlmacen): Promise<void> {
    const fechaActual = parsearFechaLocal(item.fechaCaducidad);
    const alerta = await this.alertCtrl.create({
      header: 'Editar',
      subHeader: item.nombreIngrediente,
      message: item.esPerecedero ? 'Cantidad en gramos o ml, y fecha de vencimiento.' : 'Cantidad en gramos o ml.',
      inputs: [
        {
          name: 'cantidad',
          type: 'number',
          label: 'Cantidad (g/ml)',
          placeholder: 'Cantidad en g o ml',
          value: item.cantidadEnGramosOMl,
          min: 1
        },
        ...(item.esPerecedero
          ? [{ name: 'fecha', type: 'date' as const, label: 'Vence', value: fechaActual ? aFechaLocal(fechaActual) : '' }]
          : [])
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: (valores: { cantidad: string; fecha?: string }) => {
            const cantidad = Number(valores.cantidad);
            const fecha = item.esPerecedero ? (valores.fecha ?? '') : null;
            const error = validarEdicionLote(cantidad, item.esPerecedero, fecha);
            if (error) {
              void this.notificacion.aviso(error);
              return false;
            }
            this.guardarEdicion(item, { cantidadEnGramosOMl: cantidad, esPerecedero: item.esPerecedero, fechaCaducidad: fecha });
            return true;
          }
        }
      ]
    });
    await alerta.present();
  }

  async confirmarEliminar(item: ItemAlmacen): Promise<void> {
    const alerta = await this.alertCtrl.create({
      header: '¿Eliminar de la despensa?',
      message: `Se quitará ${item.nombreIngrediente} (${formatearCantidad(item.cantidadEnGramosOMl)}).`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Eliminar', role: 'destructive', handler: () => this.eliminar(item) }
      ]
    });
    await alerta.present();
  }

  guardarEdicion(item: ItemAlmacen, datos: EditarLoteRequest): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId) return;

    this.almacenService.editar(usuarioId, item.almacenId, datos).subscribe({
      next: () => {
        void this.notificacion.exito('Despensa actualizada.');
        // Si la nueva fecha coincide con otro lote, la API los une: se recarga la lista.
        this.cargar();
      },
      error: (err: unknown) => void this.notificacion.error(mensajeDeError(err, 'No pudimos guardar el cambio.'))
    });
  }

  eliminar(item: ItemAlmacen): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId) return;

    const antes = this.items();
    this.items.set(antes.filter((i) => i.almacenId !== item.almacenId));
    this.almacenService.eliminar(usuarioId, item.almacenId).subscribe({
      next: () => void this.notificacion.exito(`${item.nombreIngrediente} se quitó de tu despensa.`),
      error: (err: unknown) => {
        this.items.set(antes);
        void this.notificacion.error(mensajeDeError(err, 'No pudimos eliminar el ingrediente.'));
      }
    });
  }
}
