import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonInfiniteScrollCustomEvent, SearchbarCustomEvent } from '@ionic/core';
import { timeOutline, flameOutline } from 'ionicons/icons';

import { Receta, RecetaService, RespuestaPaginada } from '../../../core/services/recetas/receta.service';

@Component({
  selector: 'app-recetas-list',
  standalone: false,
  templateUrl: './recetas-list.component.html',
  styleUrls: ['./recetas-list.component.scss']
})
export class RecetasListComponent implements OnInit {
  recetas: Receta[] = [];
  cargando: boolean = true;

  // Variables para la paginación y búsqueda real
  paginaActual: number = 1;
  textoBusqueda: string = '';
  hayMasRecetas: boolean = true; // Cortacorriente del scroll infinito

  iconTime = timeOutline;
  iconFlame = flameOutline;

  constructor(
    private recetaService: RecetaService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.cargarRecetas();
  }

  // event es para avisarle al scroll que ya terminó de cargar, reset es para cuando buscamos algo nuevo
  cargarRecetas(event?: IonInfiniteScrollCustomEvent<void> | null, reset: boolean = false): void {
    if (reset) {
      this.paginaActual = 1;
      this.recetas = [];
      this.hayMasRecetas = true;
      this.cargando = true;
    }

    this.recetaService.obtenerRecetas(this.paginaActual, 20, this.textoBusqueda).subscribe({
      next: (response: RespuestaPaginada<Receta>) => {
        const nuevasRecetas: Receta[] = response.data ?? [];

        // Juntamos las recetas que ya teníamos con las nuevas
        this.recetas = [...this.recetas, ...nuevasRecetas];

        // Validamos si llegamos al final de la base de datos
        if (this.paginaActual >= response.totalPaginas || nuevasRecetas.length === 0) {
          this.hayMasRecetas = false;
        }

        this.cargando = false;
        event?.target.complete(); // Apaga la ruedita del scroll infinito
      },
      error: (err: unknown) => {
        console.error('Error al traer las recetas', err);
        this.cargando = false;
        event?.target.complete();
      }
    });
  }

  buscarReceta(event: SearchbarCustomEvent): void {
    this.textoBusqueda = event.detail.value ?? '';
    // Mandamos a cargar desde cero activando el reset
    this.cargarRecetas(null, true);
  }

  cargarMasRecetas(event: IonInfiniteScrollCustomEvent<void>): void {
    this.paginaActual++;
    this.cargarRecetas(event, false);
  }

  abrirReceta(id: number): void {
    this.router.navigate(['/tabs/recetas', id]);
  }
}
