import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { Ingrediente, PerfilSalud } from '../../../core/models';
import { IngredienteService } from '../../../core/services/ingrediente/ingrediente.service';
import { SaludService } from '../../../core/services/salud/salud.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { SESION_PRUEBA } from '../../../core/testing';
import { PerfilSaludComponent } from './perfil-salud.component';

const PERFIL: PerfilSalud = {
  sexo: 'M',
  fechaNacimiento: '1990-03-15',
  peso: 80,
  altura: 180,
  nivelActividad: 'Moderada',
  metaFisica: 'Mantener Peso',
  imc: 24.69,
  tmb: 1755,
  necesidadCalorica: 2720,
  caloriasMantencion: 2720,
  objetivoProteinas: 128,
  objetivoCarbohidratos: 380,
  objetivoGrasas: 76,
  esVegetariano: false,
  esVegano: false,
  esCeliaco: true,
  intoleranteLactosa: false,
  ultimaActualizacion: '2026-11-01T10:00:00',
  alergias: [{ ingredienteId: 5, nombreIngrediente: 'Maní' }]
};

const LECHE: Ingrediente = {
  ingredienteId: 2,
  nombreEspanol: 'Leche',
  nombreOriginal: 'Milk',
  imagenUrl: '',
  categoria: 'Lácteos y Huevos',
  diasVidaUtilEstimada: 7
};

describe('PerfilSaludComponent', () => {
  let salud: { obtenerPerfil: ReturnType<typeof vi.fn>; actualizar: ReturnType<typeof vi.fn> };
  let buscar: ReturnType<typeof vi.fn>;
  let notificacion: { exito: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.setItem('chef_sesion', JSON.stringify(SESION_PRUEBA));
    salud = { obtenerPerfil: vi.fn(() => of(null)), actualizar: vi.fn(() => of({ message: 'ok' })) };
    buscar = vi.fn(() => of([LECHE]));
    notificacion = { exito: vi.fn(), error: vi.fn() };
    TestBed.configureTestingModule({
      imports: [PerfilSaludComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: SaludService, useValue: salud },
        { provide: IngredienteService, useValue: { buscar } },
        { provide: NotificacionService, useValue: notificacion }
      ]
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  const crear = () => {
    const fixture = TestBed.createComponent(PerfilSaludComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  const completar = (c: PerfilSaludComponent) =>
    c.form.patchValue({ sexo: 'M', fechaNacimiento: '1996-01-01', peso: 80, altura: 180, nivelActividad: 'Moderada' });

  it('sin perfil guardado muestra el formulario vacío y sin resultado', () => {
    const c = crear();
    expect(salud.obtenerPerfil).toHaveBeenCalledWith('u-1');
    expect(c.perfilGuardado()).toBeNull();
    expect(c.form.invalid).toBe(true);
    expect(c.vistaPrevia()).toBeNull();
  });

  it('rellena el formulario con el perfil guardado', () => {
    salud.obtenerPerfil.mockReturnValue(of(PERFIL));
    const c = crear();
    expect(c.form.getRawValue()).toMatchObject({ sexo: 'M', fechaNacimiento: '1990-03-15', peso: 80, esCeliaco: true });
    expect(c.alergias()).toEqual(PERFIL.alergias);
  });

  it('calcula la vista previa mientras se completa', () => {
    vi.setSystemTime(new Date(2026, 5, 1));
    const c = crear();
    completar(c);

    expect(c.vistaPrevia()).toMatchObject({ imc: 24.69, caloriasMantencion: 2759, caloriasObjetivo: 2759 });
    expect(c.categoriaImc()?.texto).toBe('Peso normal');

    c.form.patchValue({ metaFisica: 'Bajar de Peso' });
    expect(c.vistaPrevia()?.caloriasObjetivo).toBe(2259);
  });

  it('no calcula con datos fuera de rango', () => {
    const c = crear();
    completar(c);
    c.form.patchValue({ altura: 50 });
    expect(c.vistaPrevia()).toBeNull();
    c.form.patchValue({ altura: 180, fechaNacimiento: '2020-01-01' }); // 6 años
    expect(c.form.controls.fechaNacimiento.hasError('edad')).toBe(true);
    expect(c.vistaPrevia()).toBeNull();
  });

  it('vegano implica vegetariano', () => {
    const c = crear();
    c.form.controls.esVegano.setValue(true);
    expect(c.form.controls.esVegetariano.value).toBe(true);
    expect(c.form.controls.esVegetariano.disabled).toBe(true);
    c.form.controls.esVegano.setValue(false);
    expect(c.form.controls.esVegetariano.enabled).toBe(true);
  });

  it('busca alergias con al menos 2 letras y no las duplica', () => {
    const c = crear();
    const evento = (value: string) => ({ detail: { value } }) as unknown as Event;

    c.onBuscarAlergia(evento('l'));
    vi.advanceTimersByTime(400);
    expect(buscar).not.toHaveBeenCalled();

    c.onBuscarAlergia(evento('lec'));
    vi.advanceTimersByTime(400);
    expect(buscar).toHaveBeenCalledWith('lec', 10);
    expect(c.resultadosAlergia()).toEqual([LECHE]);

    c.agregarAlergia(LECHE);
    c.agregarAlergia(LECHE);
    expect(c.alergias()).toEqual([{ ingredienteId: 2, nombreIngrediente: 'Leche' }]);
    expect(c.resultadosAlergia()).toEqual([]);

    c.quitarAlergia(2);
    expect(c.alergias()).toEqual([]);
  });

  it('guarda los datos y las alergias, y vuelve al perfil', () => {
    salud.obtenerPerfil.mockReturnValue(of(PERFIL));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const c = crear();
    c.form.patchValue({ esVegano: true });

    c.guardar();

    expect(salud.actualizar).toHaveBeenCalledWith({
      usuarioId: 'u-1',
      sexo: 'M',
      fechaNacimiento: '1990-03-15',
      peso: 80,
      altura: 180,
      nivelActividad: 'Moderada',
      metaFisica: 'Mantener Peso',
      esVegetariano: true,
      esVegano: true,
      esCeliaco: true,
      intoleranteLactosa: false,
      alergiasIngredienteIds: [5]
    });
    expect(notificacion.exito).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/tabs/perfil']);
  });

  it('no envía un formulario incompleto', () => {
    const c = crear();
    c.guardar();
    expect(salud.actualizar).not.toHaveBeenCalled();
    expect(c.form.controls.sexo.touched).toBe(true);
  });

  it('muestra el error de validación de la API', () => {
    salud.obtenerPerfil.mockReturnValue(of(PERFIL));
    salud.actualizar.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 400, error: { message: 'La altura debe estar entre 100 y 250 cm.' } }))
    );
    const c = crear();
    c.guardar();

    expect(notificacion.error).toHaveBeenCalledWith('La altura debe estar entre 100 y 250 cm.');
    expect(c.guardando()).toBe(false);
  });

  it('si falla la carga permite reintentar', () => {
    salud.obtenerPerfil.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 }))).mockReturnValueOnce(of(PERFIL));
    const c = crear();
    expect(c.mensajeError()).toBeTruthy();
    c.cargar();
    expect(c.mensajeError()).toBeNull();
    expect(c.perfilGuardado()).toEqual(PERFIL);
  });
});
