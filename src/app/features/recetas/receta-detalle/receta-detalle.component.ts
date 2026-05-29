import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';
import {
  arrowBackOutline,
  timeOutline,
  flameOutline,
  restaurantOutline,
  leafOutline,
  heartOutline,
  heart,
  listOutline,
  checkmarkCircleOutline,
  checkmarkDoneOutline,
  nutritionOutline
} from 'ionicons/icons';

import { RecetaDetalle, RecetaService } from '../../../core/services/recetas/receta.service';

@Component({
  selector: 'app-receta-detalle',
  standalone: false,
  templateUrl: './receta-detalle.component.html',
  styleUrls: ['./receta-detalle.component.scss']
})
export class RecetaDetalleComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private recetaService = inject(RecetaService);
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);

  receta: RecetaDetalle | null = null;
  cargando: boolean = true;
  mensajeError: string | null = null;
  favorita: boolean = false;

  // Pasos parseados desde el string `instrucciones` + estado de check
  pasos: string[] = [];
  pasosCompletados: boolean[] = [];
  recetaCompletada: boolean = false;

  // Íconos expuestos al template
  iconBack = arrowBackOutline;
  iconTime = timeOutline;
  iconFlame = flameOutline;
  iconPorciones = restaurantOutline;
  iconVegano = leafOutline;
  iconHeart = heart;
  iconHeartOutline = heartOutline;
  iconList = listOutline;
  iconCheck = checkmarkCircleOutline;
  iconDone = checkmarkDoneOutline;
  iconNutrition = nutritionOutline;

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const id = Number(idParam);

    if (!idParam || Number.isNaN(id)) {
      this.mensajeError = 'Receta inválida.';
      this.cargando = false;
      return;
    }

    this.cargarReceta(id);
  }

  cargarReceta(id: number): void {
    this.cargando = true;
    this.mensajeError = null;

    this.recetaService.obtenerPorId(id).subscribe({
      next: (data: RecetaDetalle) => {
        this.receta = data;
        this.pasos = this.parsearInstrucciones(data.instrucciones);
        this.pasosCompletados = this.pasos.map(() => false);
        this.cargando = false;
      },
      error: (err: unknown) => {
        console.error('Error al cargar el detalle de la receta', err);
        this.mensajeError = 'No pudimos cargar la receta. Intenta de nuevo.';
        this.cargando = false;
      }
    });
  }

  // Convierte el string `instrucciones` en un arreglo de pasos numerables.
  // Prioriza saltos de línea (formato actual de la API); si no hay,
  // intenta separar por puntos respetando decimales y abreviaturas básicas.
  private parsearInstrucciones(texto?: string): string[] {
    if (!texto || !texto.trim()) return [];

    // 1) Intento principal: separar por saltos de línea
    let partes = texto
      .split(/\r?\n+/)
      .map(p => p.trim())
      .filter(p => p.length > 0);

    // 2) Fallback: si vino todo en una sola línea, separamos por puntos
    //    evitando romper "1.5 tazas" o "Sr." con un lookbehind de letra/cierre.
    if (partes.length <= 1) {
      partes = texto
        .split(/(?<=[a-zñáéíóúA-ZÑÁÉÍÓÚ)\]"'])\.\s+/)
        .map(p => p.trim().replace(/\.$/, ''))
        .filter(p => p.length > 0);
    }

    return partes;
  }

  togglePaso(index: number): void {
    this.pasosCompletados[index] = !this.pasosCompletados[index];
  }

  get totalPasos(): number {
    return this.pasos.length;
  }

  get pasosHechos(): number {
    return this.pasosCompletados.filter(p => p).length;
  }

  get progreso(): number {
    if (this.totalPasos === 0) return 0;
    return this.pasosHechos / this.totalPasos;
  }

  get puedeCompletar(): boolean {
    return this.totalPasos > 0 && this.pasosHechos === this.totalPasos && !this.recetaCompletada;
  }

  async completarReceta(): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: '¿Receta completada?',
      message: 'Se descontarán los ingredientes de tu despensa.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Confirmar',
          handler: () => this.confirmarCompletado()
        }
      ]
    });
    await alert.present();
  }

  private async confirmarCompletado(): Promise<void> {
    // TODO: integrar con endpoint real, ej. POST /api/Receta/{id}/completar
    // que descontará las cantidades del inventario y sumará puntos.
    this.recetaCompletada = true;

    const toast = await this.toastCtrl.create({
      message: '¡Receta completada! 🎉',
      duration: 2000,
      color: 'success',
      position: 'top'
    });
    await toast.present();
  }

  volver(): void {
    this.router.navigate(['/tabs/recetas']);
  }

  toggleFavorita(): void {
    // TODO: integrar con endpoint de favoritos cuando exista
    this.favorita = !this.favorita;
  }

  get dificultad(): string {
    if (!this.receta) return '';
    return this.receta.tiempoMinutos > 60 ? 'Media' : 'Fácil';
  }

  get etiquetaDieta(): string {
    if (!this.receta) return '';
    if (this.receta.esVegano) return '100% Vegano';
    if (this.receta.esVegetariano) return 'Vegetariano';
    if (this.receta.esSinGluten) return 'Sin Gluten';
    return 'Receta Tradicional';
  }
}
