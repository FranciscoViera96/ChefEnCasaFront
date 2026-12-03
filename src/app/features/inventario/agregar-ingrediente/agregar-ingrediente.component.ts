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
import { Observable, Subject, catchError, debounce, map, of, switchMap, tap, timer } from 'rxjs';

import { AgregarAlmacenRequest, EstadoMadurez, Ingrediente } from '../../../core/models';
import { AlmacenService } from '../../../core/services/almacen/almacen.service';
import { CatalogoService } from '../../../core/services/catalogo/catalogo.service';
import { IngredienteService } from '../../../core/services/ingrediente/ingrediente.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { AuthStore } from '../../../core/store/auth.store';
import { calcularFechaCaducidad, esFrutaOVerdura, esPerecederoPorDefecto } from '../../../core/utils/caducidad';
import { mensajeDeError } from '../../../core/utils/http-error';
import { unidadParaApi } from '../../../core/utils/unidades';

/** Ingrediente elegido y aún no guardado en la despensa. */
interface ItemBorrador {
  ingrediente: Ingrediente;
  cantidad: number;
  unidadDeMedida: string;
  esPerecedero: boolean;
  madurez: EstadoMadurez;
  /** Fecha local `YYYY-MM-DD`. */
  fechaCaducidad: string;
}

/** Filtros del buscador: texto y categoría se combinan. */
interface FiltroBusqueda {
  termino: string;
  categoria: string;
}

/** La API de búsqueda exige al menos 2 caracteres. */
export const MINIMO_CARACTERES_BUSQUEDA = 2;
const ESPERA_ESCRITURA_MS = 400;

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
  readonly errorBusqueda = signal<string | null>(null);
  /** Cada emisión dispara una búsqueda; `inmediata` evita el debounce (cambio de categoría). */
  private readonly busqueda$ = new Subject<FiltroBusqueda & { inmediata: boolean }>();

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

  /**
   * Un único flujo de búsqueda:
   * - switchMap cancela la petición anterior (no se mezclan respuestas viejas),
   * - catchError por petición: un fallo no corta el buscador,
   * - sin distinctUntilChanged: repetir la misma búsqueda vuelve a consultar.
   */
  private configurarBusquedaReactiva(): void {
    this.busqueda$
      .pipe(
        debounce((filtro) => (filtro.inmediata ? timer(0) : timer(ESPERA_ESCRITURA_MS))),
        switchMap((filtro) => this.buscarIngredientes(filtro)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((resultados) => this.resultados.set(resultados));
  }

  private buscarIngredientes({ termino, categoria }: FiltroBusqueda): Observable<Ingrediente[]> {
    const usarTexto = termino.length >= MINIMO_CARACTERES_BUSQUEDA;
    if (!usarTexto && !categoria) {
      this.buscando.set(false);
      return of([]);
    }

    this.buscando.set(true);
    this.errorBusqueda.set(null);

    const peticion = usarTexto
      ? this.ingredienteService
          .buscar(termino, 30)
          // Con categoría elegida, se filtra el resultado del texto.
          .pipe(map((lista) => (categoria ? lista.filter((i) => i.categoria === categoria) : lista)))
      : this.ingredienteService.obtenerPorCategoria(categoria, 50);

    return peticion.pipe(
      map((lista) => lista ?? []),
      tap(() => this.buscando.set(false)),
      catchError((err: unknown) => {
        this.buscando.set(false);
        this.errorBusqueda.set(mensajeDeError(err, 'No pudimos buscar ingredientes. Intenta de nuevo.'));
        return of([]);
      })
    );
  }

  private emitirBusqueda(inmediata: boolean): void {
    this.busqueda$.next({ termino: this.termino(), categoria: this.categoriaSeleccionada(), inmediata });
  }

  onBuscar(event: Event): void {
    this.termino.set(valorEvento(event).trim());
    this.emitirBusqueda(false);
  }

  onCambiarCategoria(event: Event): void {
    this.categoriaSeleccionada.set(valorEvento(event));
    this.emitirBusqueda(true);
  }

  limpiarFiltros(): void {
    this.termino.set('');
    this.categoriaSeleccionada.set('');
    this.errorBusqueda.set(null);
    this.emitirBusqueda(true);
  }

  /** Mensaje de ayuda cuando no hay resultados que mostrar. */
  get ayudaBusqueda(): string {
    const termino = this.termino();
    if (termino.length > 0 && termino.length < MINIMO_CARACTERES_BUSQUEDA && !this.categoriaSeleccionada()) {
      return `Escribe al menos ${MINIMO_CARACTERES_BUSQUEDA} letras para buscar.`;
    }
    if (termino || this.categoriaSeleccionada()) {
      return 'No encontramos ingredientes con esos filtros.';
    }
    return 'Escribe en el buscador o elige una categoría para ver ingredientes.';
  }

  agregarBorrador(ingrediente: Ingrediente): void {
    const yaExiste = this.borradores().some((b) => b.ingrediente.ingredienteId === ingrediente.ingredienteId);
    if (yaExiste) {
      this.notificacion.aviso('Ya está en la lista');
      return;
    }

    const unidades = this.unidades();
    // Frutas y verduras se cuentan por unidad; el resto, por peso.
    const unidadSugerida = esFrutaOVerdura(ingrediente) ? 'Unidades' : 'Gramos';
    const unidadDeMedida = unidades.includes(unidadSugerida) ? unidadSugerida : (unidades[0] ?? unidadSugerida);

    this.borradores.update((lista) => [
      ...lista,
      {
        ingrediente,
        cantidad: 1,
        unidadDeMedida,
        esPerecedero: esPerecederoPorDefecto(ingrediente),
        madurez: 'normal',
        fechaCaducidad: calcularFechaCaducidad(ingrediente, 'normal')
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
    this.actualizarBorrador(item, { madurez, fechaCaducidad: calcularFechaCaducidad(item.ingrediente, madurez) });
  }

  onCambiarFecha(item: ItemBorrador, event: Event): void {
    // ion-input type="date" entrega `YYYY-MM-DD`: se guarda tal cual (sin pasar por UTC).
    const valor = valorEvento(event);
    if (valor) {
      this.actualizarBorrador(item, { fechaCaducidad: valor });
    }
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
      unidadDeMedida: unidadParaApi(b.unidadDeMedida),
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
        this.notificacion.error(mensajeDeError(err, 'No pudimos guardar. Intenta de nuevo.'));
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
