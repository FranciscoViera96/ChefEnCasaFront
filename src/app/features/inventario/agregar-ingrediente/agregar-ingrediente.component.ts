import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  CheckboxCustomEvent,
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ModalController
} from '@ionic/angular/standalone';
import { addCircleOutline, closeOutline, leafOutline, saveOutline, trashOutline } from 'ionicons/icons';
import { Subject, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';

import { AgregarAlmacenRequest, EstadoMadurez, Ingrediente } from '../../../core/models';
import { AlmacenService } from '../../../core/services/almacen/almacen.service';
import { CatalogoService } from '../../../core/services/catalogo/catalogo.service';
import { IngredienteService } from '../../../core/services/ingrediente/ingrediente.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { AuthStore } from '../../../core/store/auth.store';
import { calcularFechaCaducidad, esFrutaOVerdura } from '../../../core/utils/caducidad';

/** Ingrediente elegido y aún no guardado en la despensa. */
interface ItemBorrador {
  ingrediente: Ingrediente;
  cantidad: number;
  unidadDeMedida: string;
  esPerecedero: boolean;
  madurez: EstadoMadurez;
  fechaCaducidad: string;
}

/** Valor de un evento de Ionic (ionInput / ionChange) como string. */
function valorEvento(event: Event): string {
  return String((event as CustomEvent<{ value?: unknown }>).detail?.value ?? '');
}

@Component({
  selector: 'app-agregar-ingrediente',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonButton,
    IonIcon,
    IonTitle,
    IonSearchbar,
    IonSelect,
    IonSelectOption,
    IonContent,
    IonSpinner,
    IonList,
    IonItem,
    IonLabel,
    IonInput,
    IonCheckbox,
    IonSegment,
    IonSegmentButton
  ],
  templateUrl: './agregar-ingrediente.component.html',
  styleUrl: './agregar-ingrediente.component.scss'
})
export class AgregarIngredienteComponent implements OnInit {
  private readonly modalCtrl = inject(ModalController);
  private readonly notificacion = inject(NotificacionService);
  private readonly authStore = inject(AuthStore);
  private readonly catalogoService = inject(CatalogoService);
  private readonly ingredienteService = inject(IngredienteService);
  private readonly almacenService = inject(AlmacenService);
  private readonly destroyRef = inject(DestroyRef);

  readonly categorias = signal<string[]>([]);
  readonly unidades = signal<string[]>([]);

  readonly termino = signal('');
  readonly categoriaSeleccionada = signal('');
  readonly resultados = signal<Ingrediente[]>([]);
  readonly buscando = signal(false);
  private readonly busqueda$ = new Subject<string>();

  readonly borradores = signal<ItemBorrador[]>([]);
  readonly guardando = signal(false);

  protected readonly esFrutaOVerdura = esFrutaOVerdura;
  protected readonly iconClose = closeOutline;
  protected readonly iconAdd = addCircleOutline;
  protected readonly iconTrash = trashOutline;
  protected readonly iconSave = saveOutline;
  protected readonly iconLeaf = leafOutline;

  ngOnInit(): void {
    this.cargarCatalogos();
    this.configurarBusquedaReactiva();
  }

  private cargarCatalogos(): void {
    this.catalogoService.obtenerCategoriasIngrediente().subscribe({
      next: (data) => this.categorias.set(data ?? []),
      error: (err: unknown) => console.error('Error categorías', err)
    });

    this.catalogoService.obtenerUnidadesMedida().subscribe({
      next: (data) => this.unidades.set(data ?? []),
      error: (err: unknown) => console.error('Error unidades', err)
    });
  }

  // TODO (etapa 4): si una búsqueda falla, el error corta el stream y el
  // buscador deja de responder; y distinctUntilChanged impide repetir la
  // misma búsqueda tras limpiar el campo. Ver docs/ANALISIS_INICIAL.md.
  private configurarBusquedaReactiva(): void {
    this.busqueda$
      .pipe(
        debounceTime(400),
        distinctUntilChanged(),
        switchMap((termino) => {
          this.buscando.set(true);
          return this.ingredienteService.buscar(termino, 20);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (data) => {
          this.resultados.set(data ?? []);
          this.buscando.set(false);
        },
        error: (err: unknown) => {
          console.error('Error búsqueda', err);
          this.buscando.set(false);
        }
      });
  }

  onBuscar(event: Event): void {
    const valor = valorEvento(event).trim();
    this.termino.set(valor);
    if (!valor) {
      this.resultados.set([]);
      return;
    }
    this.busqueda$.next(valor);
  }

  onCambiarCategoria(event: Event): void {
    const categoria = valorEvento(event);
    this.categoriaSeleccionada.set(categoria);
    if (!categoria) {
      this.resultados.set([]);
      return;
    }

    this.buscando.set(true);
    this.ingredienteService.obtenerPorCategoria(categoria, 50).subscribe({
      next: (data) => {
        this.resultados.set(data ?? []);
        this.buscando.set(false);
      },
      error: (err: unknown) => {
        console.error('Error por categoría', err);
        this.buscando.set(false);
      }
    });
  }

  limpiarFiltros(): void {
    this.termino.set('');
    this.categoriaSeleccionada.set('');
    this.resultados.set([]);
  }

  agregarBorrador(ingrediente: Ingrediente): void {
    const yaExiste = this.borradores().some((b) => b.ingrediente.ingredienteId === ingrediente.ingredienteId);
    if (yaExiste) {
      this.notificacion.aviso('Ya está en la lista');
      return;
    }

    const esPerecedero = esFrutaOVerdura(ingrediente) || (ingrediente.diasVidaUtilEstimada ?? 0) > 0;
    const fecha = calcularFechaCaducidad(ingrediente, 'normal');

    this.borradores.update((lista) => [
      ...lista,
      {
        ingrediente,
        cantidad: 1,
        unidadDeMedida: this.unidades()[0] ?? 'Unidades',
        esPerecedero,
        madurez: 'normal',
        fechaCaducidad: fecha.toISOString()
      }
    ]);
  }

  quitarBorrador(ingredienteId: number): void {
    this.borradores.update((lista) => lista.filter((b) => b.ingrediente.ingredienteId !== ingredienteId));
  }

  onCambiarCantidad(item: ItemBorrador, event: Event): void {
    const valor = Number(valorEvento(event));
    if (!Number.isNaN(valor) && valor > 0) {
      this.actualizarBorrador(item, { cantidad: valor });
    }
  }

  onCambiarUnidad(item: ItemBorrador, event: Event): void {
    this.actualizarBorrador(item, { unidadDeMedida: valorEvento(event) });
  }

  onCambiarPerecedero(item: ItemBorrador, event: CheckboxCustomEvent): void {
    this.actualizarBorrador(item, { esPerecedero: event.detail.checked });
  }

  onCambiarMadurez(item: ItemBorrador, event: Event): void {
    const madurez = valorEvento(event) as EstadoMadurez;
    const fecha = calcularFechaCaducidad(item.ingrediente, madurez);
    this.actualizarBorrador(item, { madurez, fechaCaducidad: fecha.toISOString() });
  }

  onCambiarFecha(item: ItemBorrador, event: Event): void {
    const valor = valorEvento(event);
    if (valor) {
      this.actualizarBorrador(item, { fechaCaducidad: new Date(valor).toISOString() });
    }
  }

  fechaSoloDia(fechaIso: string): string {
    return fechaIso ? fechaIso.substring(0, 10) : '';
  }

  cerrar(actualizado = false): void {
    this.modalCtrl.dismiss({ actualizado });
  }

  guardar(): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId) {
      this.notificacion.error('Sesión inválida');
      return;
    }

    const borradores = this.borradores();
    if (borradores.length === 0) {
      this.notificacion.aviso('Agrega al menos un ingrediente');
      return;
    }

    const payload: AgregarAlmacenRequest[] = borradores.map((b) => ({
      usuarioId,
      ingredienteId: b.ingrediente.ingredienteId,
      cantidad: b.cantidad,
      unidadDeMedida: b.unidadDeMedida,
      esPerecedero: b.esPerecedero,
      fechaCaducidad: b.esPerecedero ? b.fechaCaducidad : null
    }));

    this.guardando.set(true);
    this.almacenService.agregarLista(payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.notificacion.exito('Ingredientes agregados ✅');
        this.cerrar(true);
      },
      error: (err: unknown) => {
        console.error('Error guardando almacén', err);
        this.guardando.set(false);
        this.notificacion.error('No pudimos guardar. Intenta de nuevo.');
      }
    });
  }

  private actualizarBorrador(item: ItemBorrador, cambios: Partial<ItemBorrador>): void {
    const id = item.ingrediente.ingredienteId;
    this.borradores.update((lista) =>
      lista.map((b) => (b.ingrediente.ingredienteId === id ? { ...b, ...cambios } : b))
    );
  }
}
