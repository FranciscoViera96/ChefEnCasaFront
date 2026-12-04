import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonProgressBar,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToolbar,
  RefresherCustomEvent,
  ViewWillEnter
} from '@ionic/angular/standalone';
import {
  alertCircleOutline,
  bagHandleOutline,
  cartOutline,
  checkmarkCircle,
  flameOutline,
  hourglassOutline,
  refreshOutline,
  sparklesOutline,
  timeOutline
} from 'ionicons/icons';

import { IngredienteFaltante, Recomendaciones, RecetaRecomendada } from '../../core/models';
import { ListaCompraService } from '../../core/services/lista-compra/lista-compra.service';
import { RecetaService } from '../../core/services/receta/receta.service';
import { NotificacionService } from '../../core/services/ui/notificacion.service';
import { AuthStore } from '../../core/store/auth.store';
import { mensajeDeError } from '../../core/utils/http-error';
import { IMAGEN_RECETA_POR_DEFECTO } from '../recetas/receta.utils';
import { colorCobertura, combinarFaltantes, textoFaltantes } from './recomendados.utils';

/** Recetas según lo que hay en la despensa (punto fuerte del proyecto: menos desperdicio). */
@Component({
  selector: 'app-recomendados',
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
    IonProgressBar,
    NgTemplateOutlet
  ],
  templateUrl: './recomendados.component.html'
})
export class RecomendadosComponent implements ViewWillEnter {
  private readonly recetaService = inject(RecetaService);
  private readonly listaCompraService = inject(ListaCompraService);
  private readonly notificacion = inject(NotificacionService);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  readonly datos = signal<Recomendaciones | null>(null);
  readonly cargando = signal(true);
  readonly mensajeError = signal<string | null>(null);
  /** Id de la receta cuyos faltantes se están agregando, o 'todas'. */
  readonly agregando = signal<number | 'todas' | null>(null);

  readonly listas = computed(() => this.datos()?.recetas.filter((r) => r.puedeCocinarse) ?? []);
  readonly casiListas = computed(() => this.datos()?.recetas.filter((r) => !r.puedeCocinarse) ?? []);
  readonly faltantesDeTodas = computed(() => combinarFaltantes(this.casiListas()));

  protected readonly imagenPorDefecto = IMAGEN_RECETA_POR_DEFECTO;
  protected readonly textoFaltantes = textoFaltantes;
  protected readonly colorCobertura = colorCobertura;
  protected readonly iconAlerta = alertCircleOutline;
  protected readonly iconDespensa = bagHandleOutline;
  protected readonly iconCarro = cartOutline;
  protected readonly iconListo = checkmarkCircle;
  protected readonly iconCalorias = flameOutline;
  protected readonly iconVence = hourglassOutline;
  protected readonly iconReintentar = refreshOutline;
  protected readonly iconRecomendados = sparklesOutline;
  protected readonly iconTiempo = timeOutline;

  /** La despensa cambia en otras pestañas: se recalcula cada vez que se entra. */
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

    // Recargas posteriores no vacían la pantalla: solo la primera muestra el spinner.
    if (!this.datos()) this.cargando.set(true);
    this.mensajeError.set(null);

    this.recetaService.obtenerRecomendadas(usuarioId).subscribe({
      next: (datos) => {
        this.datos.set(datos);
        this.cargando.set(false);
        event?.target.complete();
      },
      error: (err: unknown) => {
        console.error('Error al cargar recomendaciones', err);
        this.mensajeError.set(mensajeDeError(err, 'No pudimos calcular tus recomendaciones.'));
        this.cargando.set(false);
        event?.target.complete();
      }
    });
  }

  agregarFaltantes(receta: RecetaRecomendada, evento?: Event): void {
    evento?.stopPropagation();
    this.enviarFaltantes(receta.faltantes, receta.recetaId);
  }

  agregarTodos(): void {
    this.enviarFaltantes(this.faltantesDeTodas(), 'todas');
  }

  abrirReceta(id: number): void {
    this.router.navigate(['/tabs/recetas', id]);
  }

  abrirLista(): void {
    this.router.navigate(['/tabs/inventario/lista-compra']);
  }

  abrirDespensa(): void {
    this.router.navigate(['/tabs/inventario']);
  }

  private enviarFaltantes(faltantes: IngredienteFaltante[], origen: number | 'todas'): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId || faltantes.length === 0 || this.agregando() !== null) return;

    this.agregando.set(origen);
    this.listaCompraService.agregarFaltantes(usuarioId, faltantes).subscribe({
      next: () => {
        this.agregando.set(null);
        const n = faltantes.length;
        this.notificacion.conAccion(
          n === 1 ? 'Agregamos 1 ingrediente a tu lista.' : `Agregamos ${n} ingredientes a tu lista.`,
          'Ver lista',
          () => this.abrirLista()
        );
      },
      error: (err: unknown) => {
        this.agregando.set(null);
        this.notificacion.error(mensajeDeError(err, 'No pudimos actualizar tu lista de compras.'));
      }
    });
  }
}
