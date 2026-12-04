import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonChip,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTitle,
  IonToggle,
  IonToolbar
} from '@ionic/angular/standalone';
import { addCircleOutline, closeCircle, refreshOutline, saveOutline } from 'ionicons/icons';
import { Observable, Subject, catchError, debounceTime, map, of, startWith, switchMap } from 'rxjs';

import { AlergiaItem, Ingrediente, MetaFisica, NivelActividad, PerfilSalud, Sexo } from '../../../core/models';
import { IngredienteService } from '../../../core/services/ingrediente/ingrediente.service';
import { SaludService } from '../../../core/services/salud/salud.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { AuthStore } from '../../../core/store/auth.store';
import { aFechaLocal } from '../../../core/utils/fechas';
import { mensajeDeError } from '../../../core/utils/http-error';
import {
  LIMITES_SALUD,
  METAS_FISICAS,
  NIVELES_ACTIVIDAD,
  ResultadoNutricional,
  calcularEdad,
  calcularNutricion,
  categoriaImc
} from '../../../core/utils/nutricion';

const MINIMO_CARACTERES_BUSQUEDA = 2;

/** La edad que resulta de la fecha debe estar en el rango que acepta la API. */
function edadValida(control: AbstractControl<string>): ValidationErrors | null {
  if (!control.value) return null;
  const edad = calcularEdad(control.value);
  return edad === null || edad < LIMITES_SALUD.edadMin || edad > LIMITES_SALUD.edadMax ? { edad: true } : null;
}

/** "Mi salud": datos físicos, dieta y alergias (GET/POST /PerfilSalud). */
@Component({
  selector: 'app-perfil-salud',
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonSpinner,
    IonButton,
    IonIcon,
    IonInput,
    IonNote,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonSelect,
    IonSelectOption,
    IonToggle,
    IonList,
    IonItem,
    IonSearchbar,
    IonChip
  ],
  templateUrl: './perfil-salud.component.html'
})
export class PerfilSaludComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly saludService = inject(SaludService);
  private readonly ingredienteService = inject(IngredienteService);
  private readonly authStore = inject(AuthStore);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly limites = LIMITES_SALUD;
  readonly nivelesActividad = NIVELES_ACTIVIDAD;
  readonly metas = METAS_FISICAS;

  readonly form = this.fb.group({
    sexo: this.fb.control<Sexo | ''>('', Validators.required),
    fechaNacimiento: ['', [Validators.required, edadValida]],
    peso: this.fb.control<number | null>(null, [Validators.required, Validators.min(LIMITES_SALUD.pesoMin), Validators.max(LIMITES_SALUD.pesoMax)]),
    altura: this.fb.control<number | null>(null, [Validators.required, Validators.min(LIMITES_SALUD.alturaMin), Validators.max(LIMITES_SALUD.alturaMax)]),
    nivelActividad: this.fb.control<NivelActividad>('Sedentario'),
    metaFisica: this.fb.control<MetaFisica>('Mantener Peso'),
    esVegetariano: false,
    esVegano: false,
    esCeliaco: false,
    intoleranteLactosa: false
  });

  readonly cargando = signal(true);
  readonly mensajeError = signal<string | null>(null);
  readonly guardando = signal(false);
  /** Perfil guardado en la API (null si aún no existe). */
  readonly perfilGuardado = signal<PerfilSalud | null>(null);

  readonly alergias = signal<AlergiaItem[]>([]);
  readonly resultadosAlergia = signal<Ingrediente[]>([]);
  readonly buscandoAlergia = signal(false);
  private readonly busquedaAlergia$ = new Subject<string>();

  private readonly valores = toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())), {
    initialValue: this.form.getRawValue()
  });

  /** Vista previa con las mismas fórmulas de la API; null mientras falten datos válidos. */
  readonly vistaPrevia = computed<ResultadoNutricional | null>(() => {
    const v = this.valores();
    const edad = v.fechaNacimiento ? calcularEdad(v.fechaNacimiento) : null;
    const datosValidos =
      v.sexo &&
      edad !== null &&
      edad >= LIMITES_SALUD.edadMin &&
      edad <= LIMITES_SALUD.edadMax &&
      v.peso !== null &&
      v.peso >= LIMITES_SALUD.pesoMin &&
      v.peso <= LIMITES_SALUD.pesoMax &&
      v.altura !== null &&
      v.altura >= LIMITES_SALUD.alturaMin &&
      v.altura <= LIMITES_SALUD.alturaMax;
    if (!datosValidos) return null;

    return calcularNutricion({
      pesoKg: Number(v.peso),
      alturaCm: Number(v.altura),
      edad: edad!,
      sexo: v.sexo as Sexo,
      nivelActividad: v.nivelActividad,
      meta: v.metaFisica
    });
  });

  readonly categoriaImc = computed(() => {
    const previa = this.vistaPrevia();
    return previa ? categoriaImc(previa.imc) : null;
  });

  /** Fecha máxima del selector (hoy). */
  readonly hoy = aFechaLocal(new Date());

  protected readonly iconGuardar = saveOutline;
  protected readonly iconQuitar = closeCircle;
  protected readonly iconAgregar = addCircleOutline;
  protected readonly iconReintentar = refreshOutline;

  ngOnInit(): void {
    // Vegano implica vegetariano.
    this.form.controls.esVegano.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((vegano) => {
      const vegetariano = this.form.controls.esVegetariano;
      if (vegano) {
        vegetariano.setValue(true);
        vegetariano.disable({ emitEvent: false });
      } else {
        vegetariano.enable({ emitEvent: false });
      }
    });

    this.busquedaAlergia$
      .pipe(
        debounceTime(350),
        switchMap((termino) => this.buscarIngredientes(termino)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((lista) => this.resultadosAlergia.set(lista));

    this.cargar();
  }

  cargar(): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId) {
      this.mensajeError.set('Sesión inválida.');
      this.cargando.set(false);
      return;
    }

    this.cargando.set(true);
    this.mensajeError.set(null);
    this.saludService.obtenerPerfil(usuarioId).subscribe({
      next: (perfil) => {
        this.perfilGuardado.set(perfil);
        if (perfil) this.rellenar(perfil);
        this.cargando.set(false);
      },
      error: (err: unknown) => {
        this.mensajeError.set(mensajeDeError(err, 'No pudimos cargar tu perfil de salud.'));
        this.cargando.set(false);
      }
    });
  }

  private rellenar(perfil: PerfilSalud): void {
    this.form.setValue({
      sexo: perfil.sexo ?? '',
      fechaNacimiento: perfil.fechaNacimiento?.slice(0, 10) ?? '',
      // Perfiles antiguos pueden tener 0: se dejan vacíos para que el usuario los complete.
      peso: perfil.peso || null,
      altura: perfil.altura || null,
      nivelActividad: perfil.nivelActividad || 'Sedentario',
      metaFisica: perfil.metaFisica || 'Mantener Peso',
      esVegetariano: perfil.esVegetariano,
      esVegano: perfil.esVegano,
      esCeliaco: perfil.esCeliaco,
      intoleranteLactosa: perfil.intoleranteLactosa
    });
    this.alergias.set(perfil.alergias ?? []);
  }

  // --- Alergias ---

  onBuscarAlergia(event: Event): void {
    const termino = String((event as CustomEvent<{ value?: string }>).detail?.value ?? '').trim();
    this.busquedaAlergia$.next(termino);
  }

  private buscarIngredientes(termino: string): Observable<Ingrediente[]> {
    if (termino.length < MINIMO_CARACTERES_BUSQUEDA) {
      this.buscandoAlergia.set(false);
      return of([]);
    }
    this.buscandoAlergia.set(true);
    return this.ingredienteService.buscar(termino, 10).pipe(
      map((lista) => {
        this.buscandoAlergia.set(false);
        return lista ?? [];
      }),
      startWith([] as Ingrediente[]),
      catchError(() => {
        this.buscandoAlergia.set(false);
        this.notificacion.error('No pudimos buscar ingredientes.');
        return of([]);
      })
    );
  }

  agregarAlergia(ingrediente: Ingrediente): void {
    if (!this.alergias().some((a) => a.ingredienteId === ingrediente.ingredienteId)) {
      this.alergias.update((lista) => [
        ...lista,
        { ingredienteId: ingrediente.ingredienteId, nombreIngrediente: ingrediente.nombreEspanol }
      ]);
    }
    this.resultadosAlergia.set([]);
  }

  quitarAlergia(ingredienteId: number): void {
    this.alergias.update((lista) => lista.filter((a) => a.ingredienteId !== ingredienteId));
  }

  // --- Guardar ---

  guardar(): void {
    const usuarioId = this.authStore.usuario()?.usuarioId;
    if (!usuarioId || this.form.invalid || this.guardando()) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    this.guardando.set(true);
    this.saludService
      .actualizar({
        usuarioId,
        sexo: v.sexo as Sexo,
        fechaNacimiento: v.fechaNacimiento.slice(0, 10),
        peso: Number(v.peso),
        altura: Number(v.altura),
        nivelActividad: v.nivelActividad,
        metaFisica: v.metaFisica,
        esVegetariano: v.esVegetariano || v.esVegano,
        esVegano: v.esVegano,
        esCeliaco: v.esCeliaco,
        intoleranteLactosa: v.intoleranteLactosa,
        alergiasIngredienteIds: this.alergias().map((a) => a.ingredienteId)
      })
      .subscribe({
        next: () => {
          this.guardando.set(false);
          this.notificacion.exito('Perfil de salud guardado.');
          this.router.navigate(['/tabs/perfil']);
        },
        error: (err: unknown) => {
          this.guardando.set(false);
          // Ej.: "La altura debe estar entre 100 y 250 cm."
          this.notificacion.error(mensajeDeError(err, 'No pudimos guardar tu perfil de salud.'));
        }
      });
  }
}
