import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToolbar,
  RefresherCustomEvent,
  ViewWillEnter
} from '@ionic/angular/standalone';
import { alertCircleOutline, cartOutline, refreshOutline, sparklesOutline, trashOutline } from 'ionicons/icons';

import { ItemListaCompra } from '../../../core/models';
import { ListaCompraService } from '../../../core/services/lista-compra/lista-compra.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { AuthStore } from '../../../core/store/auth.store';
import { mensajeDeError } from '../../../core/utils/http-error';
import { formatearCantidad } from '../../../core/utils/unidades';

export interface GrupoListaCompra {
  categoria: string;
  items: ItemListaCompra[];
}

/** Agrupa por categoría (orden alfabético); dentro, primero lo pendiente. */
export function agruparPorCategoria(items: ItemListaCompra[]): GrupoListaCompra[] {
  const grupos = new Map<string, ItemListaCompra[]>();
  for (const item of items) {
    const categoria = item.categoria?.trim() || 'Otros';
    grupos.set(categoria, [...(grupos.get(categoria) ?? []), item]);
  }
  return [...grupos.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'es'))
    .map(([categoria, lista]) => ({
      categoria,
      items: [...lista].sort((a, b) => Number(a.comprado) - Number(b.comprado) || a.nombre.localeCompare(b.nombre, 'es'))
    }));
}

@Component({
  selector: 'app-lista-compra',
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
    IonCheckbox,
    IonFooter
  ],
  templateUrl: './lista-compra.component.html'
})
export class ListaCompraComponent implements ViewWillEnter {
  private readonly listaCompraService = inject(ListaCompraService);
  private readonly notificacion = inject(NotificacionService);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  readonly items = signal<ItemListaCompra[]>([]);
  readonly cargando = signal(true);
  readonly mensajeError = signal<string | null>(null);
  readonly pasando = signal(false);

  readonly grupos = computed(() => agruparPorCategoria(this.items()));
  readonly comprados = computed(() => this.items().filter((i) => i.comprado).length);

  protected readonly formatearCantidad = formatearCantidad;
  protected readonly iconAlerta = alertCircleOutline;
  protected readonly iconCarro = cartOutline;
  protected readonly iconReintentar = refreshOutline;
  protected readonly iconRecomendados = sparklesOutline;
  protected readonly iconQuitar = trashOutline;

  ionViewWillEnter(): void {
    this.cargar();
  }

  private get usuarioId(): string | undefined {
    return this.authStore.usuario()?.usuarioId;
  }

  cargar(event?: RefresherCustomEvent): void {
    const usuarioId = this.usuarioId;
    if (!usuarioId) {
      this.mensajeError.set('Sesión inválida.');
      this.cargando.set(false);
      event?.target.complete();
      return;
    }

    this.mensajeError.set(null);
    this.listaCompraService.obtener(usuarioId).subscribe({
      next: (lista) => {
        this.items.set(lista?.items ?? []);
        this.cargando.set(false);
        event?.target.complete();
      },
      error: (err: unknown) => {
        console.error('Error al cargar la lista de compras', err);
        this.mensajeError.set(mensajeDeError(err, 'No pudimos cargar tu lista de compras.'));
        this.cargando.set(false);
        event?.target.complete();
      }
    });
  }

  /** Cambio optimista: si la API falla, se revierte. */
  alternarComprado(item: ItemListaCompra): void {
    const usuarioId = this.usuarioId;
    if (!usuarioId) return;

    const comprado = !item.comprado;
    this.actualizarItem(item.detalleId, comprado);
    this.listaCompraService.marcarComprado(usuarioId, item.detalleId, comprado).subscribe({
      error: (err: unknown) => {
        this.actualizarItem(item.detalleId, !comprado);
        this.notificacion.error(mensajeDeError(err, 'No pudimos actualizar el ítem.'));
      }
    });
  }

  quitar(item: ItemListaCompra): void {
    const usuarioId = this.usuarioId;
    if (!usuarioId) return;

    const antes = this.items();
    this.items.set(antes.filter((i) => i.detalleId !== item.detalleId));
    this.listaCompraService.quitar(usuarioId, item.detalleId).subscribe({
      error: (err: unknown) => {
        this.items.set(antes);
        this.notificacion.error(mensajeDeError(err, 'No pudimos quitar el ítem.'));
      }
    });
  }

  pasarADespensa(): void {
    const usuarioId = this.usuarioId;
    if (!usuarioId || this.comprados() === 0 || this.pasando()) return;

    this.pasando.set(true);
    this.listaCompraService.pasarADespensa(usuarioId).subscribe({
      next: (resultado) => {
        this.pasando.set(false);
        this.items.update((items) => items.filter((i) => !i.comprado));
        const n = resultado.movidos;
        this.notificacion.conAccion(
          n === 1 ? '1 ingrediente pasó a tu despensa.' : `${n} ingredientes pasaron a tu despensa.`,
          'Ver despensa',
          () => this.router.navigate(['/tabs/inventario'])
        );
      },
      error: (err: unknown) => {
        this.pasando.set(false);
        this.notificacion.error(mensajeDeError(err, 'No pudimos pasar los ingredientes a tu despensa.'));
      }
    });
  }

  abrirRecomendados(): void {
    this.router.navigate(['/tabs/recomendados']);
  }

  private actualizarItem(detalleId: number, comprado: boolean): void {
    this.items.update((items) => items.map((i) => (i.detalleId === detalleId ? { ...i, comprado } : i)));
  }
}
