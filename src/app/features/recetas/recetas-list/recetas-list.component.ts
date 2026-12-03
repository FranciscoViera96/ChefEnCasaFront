import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonIcon,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonSearchbar,
  IonSpinner,
  IonTitle,
  IonToolbar,
  InfiniteScrollCustomEvent,
  SearchbarCustomEvent,
  ViewWillEnter
} from '@ionic/angular/standalone';
import {
  alertCircleOutline,
  flameOutline,
  options,
  refreshOutline,
  searchOutline,
  timeOutline
} from 'ionicons/icons';
import { Subject, catchError, map, of, switchMap } from 'rxjs';

import { RecetaResumen, RespuestaPaginada } from '../../../core/models';
import { RecetaService } from '../../../core/services/receta/receta.service';
import { SaludService } from '../../../core/services/salud/salud.service';
import { AuthStore } from '../../../core/store/auth.store';
import { mensajeDeError } from '../../../core/utils/http-error';
import { firmaFiltrosSalud, resumirFiltrosSalud } from '../../../core/utils/nutricion';
import { IMAGEN_RECETA_POR_DEFECTO, dificultadReceta, etiquetaDieta } from '../receta.utils';

const TAMANO_PAGINA = 20;

/** Pedido de una página: la búsqueda y el número de página viajan juntos. */
interface PedidoPagina {
  pagina: number;
  busqueda: string;
  /** Evento del scroll infinito a completar cuando llegue la respuesta. */
  evento?: InfiniteScrollCustomEvent | null;
}

type ResultadoPagina =
  | { ok: true; pedido: PedidoPagina; respuesta: RespuestaPaginada<RecetaResumen> }
  | { ok: false; pedido: PedidoPagina; error: unknown };

@Component({
  selector: 'app-recetas-list',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonSearchbar,
    IonContent,
    IonSpinner,
    IonButton,
    IonCard,
    IonCardHeader,
    IonCardSubtitle,
    IonCardTitle,
    IonCardContent,
    IonIcon,
    IonInfiniteScroll,
    IonInfiniteScrollContent
  ],
  templateUrl: './recetas-list.component.html',
  styleUrl: './recetas-list.component.scss'
})
export class RecetasListComponent implements OnInit, ViewWillEnter {
  private readonly recetaService = inject(RecetaService);
  private readonly saludService = inject(SaludService);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly recetas = signal<RecetaResumen[]>([]);
  readonly cargando = signal(true);
  readonly hayMasRecetas = signal(true);
  readonly mensajeError = signal<string | null>(null);
  readonly textoBusqueda = signal('');
  /** Filtros de salud que aplica la API, p. ej. "Vegana · 2 alergias" ('' si no hay). */
  readonly filtrosSalud = signal('');
  private firmaFiltros: string | null = null;

  /** Última página cargada con éxito. */
  private paginaActual = 0;
  private readonly pedidos$ = new Subject<PedidoPagina>();

  protected readonly iconTime = timeOutline;
  protected readonly iconFlame = flameOutline;
  protected readonly iconAlerta = alertCircleOutline;
  protected readonly iconReintentar = refreshOutline;
  protected readonly iconBuscar = searchOutline;
  protected readonly iconFiltros = options;
  protected readonly imagenPorDefecto = IMAGEN_RECETA_POR_DEFECTO;
  protected readonly etiquetaDieta = etiquetaDieta;
  protected readonly dificultad = dificultadReceta;

  ngOnInit(): void {
    // switchMap cancela la petición anterior: una respuesta lenta de una
    // búsqueda vieja ya no se mezcla con los resultados de la nueva.
    this.pedidos$
      .pipe(
        switchMap((pedido) =>
          this.recetaService.obtenerRecetas(pedido.pagina, TAMANO_PAGINA, pedido.busqueda, this.authStore.usuario()?.usuarioId).pipe(
            map((respuesta): ResultadoPagina => ({ ok: true, pedido, respuesta })),
            catchError((error: unknown) => of<ResultadoPagina>({ ok: false, pedido, error }))
          )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((resultado) => this.procesarResultado(resultado));

    this.reiniciar();
  }

  /**
   * Al volver a la pestaña revisa el perfil de salud: si el usuario cambió su dieta o
   * alergias, el listado se recarga para aplicar los filtros nuevos.
   */
  ionViewWillEnter(): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId) return;

    this.saludService.obtenerPerfil(usuarioId).subscribe({
      next: (salud) => {
        const firma = firmaFiltrosSalud(salud);
        this.filtrosSalud.set(salud ? resumirFiltrosSalud(salud) : '');
        if (this.firmaFiltros !== null && firma !== this.firmaFiltros) this.reiniciar();
        this.firmaFiltros = firma;
      },
      error: (err: unknown) => console.warn('No se pudo cargar el perfil de salud', err)
    });
  }

  abrirSalud(): void {
    this.router.navigate(['/tabs/perfil/salud']);
  }

  /** Vuelve a la página 1 con la búsqueda actual. */
  reiniciar(): void {
    this.paginaActual = 0;
    this.recetas.set([]);
    this.hayMasRecetas.set(true);
    this.mensajeError.set(null);
    this.cargando.set(true);
    this.pedidos$.next({ pagina: 1, busqueda: this.textoBusqueda() });
  }

  buscarReceta(event: SearchbarCustomEvent): void {
    this.textoBusqueda.set((event.detail.value ?? '').trim());
    this.reiniciar();
  }

  cargarMasRecetas(event: InfiniteScrollCustomEvent): void {
    this.pedidos$.next({ pagina: this.paginaActual + 1, busqueda: this.textoBusqueda(), evento: event });
  }

  private procesarResultado(resultado: ResultadoPagina): void {
    const { pedido } = resultado;
    this.cargando.set(false);
    pedido.evento?.target.complete();

    if (!resultado.ok) {
      console.error('Error al traer las recetas', resultado.error);
      // La página no avanza: el próximo scroll reintenta la misma.
      if (pedido.pagina === 1) {
        this.mensajeError.set(mensajeDeError(resultado.error, 'No pudimos cargar las recetas.'));
      }
      return;
    }

    const nuevas = resultado.respuesta.data ?? [];
    this.paginaActual = pedido.pagina;
    this.recetas.update((actuales) => (pedido.pagina === 1 ? nuevas : [...actuales, ...nuevas]));

    if (pedido.pagina >= resultado.respuesta.totalPaginas || nuevas.length === 0) {
      this.hayMasRecetas.set(false);
    }
  }

  abrirReceta(id: number): void {
    this.router.navigate(['/tabs/recetas', id]);
  }
}
