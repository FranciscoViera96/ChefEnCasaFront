import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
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
  SearchbarCustomEvent
} from '@ionic/angular/standalone';
import { flameOutline, timeOutline } from 'ionicons/icons';

import { RecetaResumen } from '../../../core/models';
import { RecetaService } from '../../../core/services/receta/receta.service';
import { IMAGEN_RECETA_POR_DEFECTO, dificultadReceta, etiquetaDieta } from '../receta.utils';

const TAMANO_PAGINA = 20;

@Component({
  selector: 'app-recetas-list',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonSearchbar,
    IonContent,
    IonSpinner,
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
export class RecetasListComponent implements OnInit {
  private readonly recetaService = inject(RecetaService);
  private readonly router = inject(Router);

  readonly recetas = signal<RecetaResumen[]>([]);
  readonly cargando = signal(true);
  readonly hayMasRecetas = signal(true);

  private paginaActual = 1;
  private textoBusqueda = '';

  protected readonly iconTime = timeOutline;
  protected readonly iconFlame = flameOutline;
  protected readonly imagenPorDefecto = IMAGEN_RECETA_POR_DEFECTO;
  protected readonly etiquetaDieta = etiquetaDieta;
  protected readonly dificultad = dificultadReceta;

  ngOnInit(): void {
    this.cargarRecetas();
  }

  /**
   * Carga la página actual y la agrega al listado.
   * @param event evento del scroll infinito, para avisarle que terminó.
   * @param reset true cuando cambia la búsqueda: vuelve a la página 1.
   */
  cargarRecetas(event?: InfiniteScrollCustomEvent | null, reset = false): void {
    if (reset) {
      this.paginaActual = 1;
      this.recetas.set([]);
      this.hayMasRecetas.set(true);
      this.cargando.set(true);
    }

    this.recetaService.obtenerRecetas(this.paginaActual, TAMANO_PAGINA, this.textoBusqueda).subscribe({
      next: (respuesta) => {
        const nuevas = respuesta.data ?? [];
        this.recetas.update((actuales) => [...actuales, ...nuevas]);

        if (this.paginaActual >= respuesta.totalPaginas || nuevas.length === 0) {
          this.hayMasRecetas.set(false);
        }

        this.cargando.set(false);
        event?.target.complete();
      },
      error: (err: unknown) => {
        console.error('Error al traer las recetas', err);
        this.cargando.set(false);
        event?.target.complete();
      }
    });
  }

  buscarReceta(event: SearchbarCustomEvent): void {
    this.textoBusqueda = event.detail.value ?? '';
    this.cargarRecetas(null, true);
  }

  cargarMasRecetas(event: InfiniteScrollCustomEvent): void {
    this.paginaActual++;
    this.cargarRecetas(event);
  }

  abrirReceta(id: number): void {
    this.router.navigate(['/tabs/recetas', id]);
  }
}
