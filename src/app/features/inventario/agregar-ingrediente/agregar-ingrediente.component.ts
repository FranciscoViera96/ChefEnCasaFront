import { Component, OnInit, inject } from '@angular/core';
import { ModalController, ToastController } from '@ionic/angular';
import {
  closeOutline,
  searchOutline,
  addCircleOutline,
  trashOutline,
  saveOutline,
  leafOutline
} from 'ionicons/icons';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';

import { AuthStore } from '../../../core/store/auth.store';
import { CatalogoService } from '../../../core/services/catalogo/catalogo.service';
import {
  Ingrediente,
  IngredienteService
} from '../../../core/services/ingrediente/ingrediente.service';
import {
  AlmacenService,
  EstadoMadurez,
  ItemAlmacenRequest
} from '../../../core/services/almacen/almacen.service';

interface ItemBorrador {
  ingrediente: Ingrediente;
  cantidad: number;
  unidadDeMedida: string;
  esPerecedero: boolean;
  madurez: EstadoMadurez;
  fechaCaducidad: string;
}

@Component({
  selector: 'app-agregar-ingrediente',
  standalone: false,
  templateUrl: './agregar-ingrediente.component.html',
  styleUrls: ['./agregar-ingrediente.component.scss']
})
export class AgregarIngredienteComponent implements OnInit {
  private modalCtrl = inject(ModalController);
  private toastCtrl = inject(ToastController);
  private authStore = inject(AuthStore);
  private catalogoService = inject(CatalogoService);
  private ingredienteService = inject(IngredienteService);
  private almacenService = inject(AlmacenService);

  categorias: string[] = [];
  unidades: string[] = [];

  termino: string = '';
  categoriaSeleccionada: string = '';
  resultados: Ingrediente[] = [];
  buscando: boolean = false;
  private busqueda$ = new Subject<string>();

  borradores: ItemBorrador[] = [];
  guardando: boolean = false;

  iconClose = closeOutline;
  iconSearch = searchOutline;
  iconAdd = addCircleOutline;
  iconTrash = trashOutline;
  iconSave = saveOutline;
  iconLeaf = leafOutline;

  ngOnInit(): void {
    this.cargarCatalogos();
    this.configurarBusquedaReactiva();
  }

  private cargarCatalogos(): void {
    this.catalogoService.obtenerCategoriasIngrediente().subscribe({
      next: (data) => (this.categorias = data ?? []),
      error: (err) => console.error('Error categorías', err)
    });

    this.catalogoService.obtenerUnidadesMedida().subscribe({
      next: (data) => (this.unidades = data ?? []),
      error: (err) => console.error('Error unidades', err)
    });
  }

  private configurarBusquedaReactiva(): void {
    this.busqueda$
      .pipe(
        debounceTime(400),
        distinctUntilChanged(),
        switchMap((termino) => {
          this.buscando = true;
          return this.ingredienteService.buscar(termino, 20);
        })
      )
      .subscribe({
        next: (data) => {
          this.resultados = data ?? [];
          this.buscando = false;
        },
        error: (err) => {
          console.error('Error búsqueda', err);
          this.buscando = false;
        }
      });
  }

  private valorEvento(event: Event): string {
    return String((event as CustomEvent).detail?.value ?? '');
  }

  onBuscar(event: Event): void {
    const valor = this.valorEvento(event).trim();
    this.termino = valor;
    if (!valor) {
      this.resultados = [];
      return;
    }
    this.busqueda$.next(valor);
  }

  onCambiarCategoria(event: Event): void {
    this.categoriaSeleccionada = this.valorEvento(event);
    if (!this.categoriaSeleccionada) {
      this.resultados = [];
      return;
    }
    this.buscando = true;
    this.ingredienteService.obtenerPorCategoria(this.categoriaSeleccionada, 50).subscribe({
      next: (data) => {
        this.resultados = data ?? [];
        this.buscando = false;
      },
      error: (err) => {
        console.error('Error por categoría', err);
        this.buscando = false;
      }
    });
  }

  limpiarFiltros(): void {
    this.termino = '';
    this.categoriaSeleccionada = '';
    this.resultados = [];
  }

  agregarBorrador(ing: Ingrediente): void {
    const yaExiste = this.borradores.find((b) => b.ingrediente.ingredienteId === ing.ingredienteId);
    if (yaExiste) {
      this.mostrarToast('Ya está en la lista', 'warning');
      return;
    }

    const esPerecedero = this.almacenService.esFrutaOVerdura(ing) || ing.diasVidaUtilEstimada > 0;
    const fecha = this.almacenService.calcularFechaCaducidad(ing, 'normal');

    this.borradores.push({
      ingrediente: ing,
      cantidad: 1,
      unidadDeMedida: this.unidades[0] ?? 'unidad',
      esPerecedero,
      madurez: 'normal',
      fechaCaducidad: fecha.toISOString()
    });
  }

  quitarBorrador(index: number): void {
    this.borradores.splice(index, 1);
  }

  esFrutaOVerdura(item: ItemBorrador): boolean {
    return this.almacenService.esFrutaOVerdura(item.ingrediente);
  }

  onCambiarCantidad(item: ItemBorrador, event: Event): void {
    const valor = Number(this.valorEvento(event));
    if (!Number.isNaN(valor) && valor > 0) {
      item.cantidad = valor;
    }
  }

  onCambiarUnidad(item: ItemBorrador, event: Event): void {
    item.unidadDeMedida = this.valorEvento(event);
  }

  onCambiarPerecedero(item: ItemBorrador, event: Event): void {
    item.esPerecedero = !!(event as CustomEvent).detail?.checked;
  }

  onCambiarMadurez(item: ItemBorrador, event: Event): void {
    const valor = this.valorEvento(event) as EstadoMadurez;
    item.madurez = valor;
    const fecha = this.almacenService.calcularFechaCaducidad(item.ingrediente, valor);
    item.fechaCaducidad = fecha.toISOString();
  }

  onCambiarFecha(item: ItemBorrador, event: Event): void {
    const valor = this.valorEvento(event);
    if (valor) item.fechaCaducidad = new Date(valor).toISOString();
  }

  fechaSoloDia(fechaIso: string): string {
    return fechaIso ? fechaIso.substring(0, 10) : '';
  }

  cerrar(actualizado: boolean = false): void {
    this.modalCtrl.dismiss({ actualizado });
  }

  guardar(): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId) {
      this.mostrarToast('Sesión inválida', 'danger');
      return;
    }
    if (this.borradores.length === 0) {
      this.mostrarToast('Agrega al menos un ingrediente', 'warning');
      return;
    }

    const payload: ItemAlmacenRequest[] = this.borradores.map((b) => ({
      usuarioId,
      ingredienteId: b.ingrediente.ingredienteId,
      cantidad: b.cantidad,
      unidadDeMedida: b.unidadDeMedida,
      esPerecedero: b.esPerecedero,
      fechaCaducidad: b.esPerecedero ? b.fechaCaducidad : null
    }));

    this.guardando = true;
    this.almacenService.agregarLista(payload).subscribe({
      next: () => {
        this.guardando = false;
        this.mostrarToast('Ingredientes agregados ✅', 'success');
        this.cerrar(true);
      },
      error: (err) => {
        console.error('Error guardando almacén', err);
        this.guardando = false;
        this.mostrarToast('No pudimos guardar. Intenta de nuevo.', 'danger');
      }
    });
  }

  private async mostrarToast(message: string, color: string): Promise<void> {
    const toast = await this.toastCtrl.create({ message, duration: 1800, color, position: 'top' });
    await toast.present();
  }
}
