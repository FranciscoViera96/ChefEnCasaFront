import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { ItemAlmacen } from '../../../core/models';
import { AlmacenService } from '../../../core/services/almacen/almacen.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { AuthStore } from '../../../core/store/auth.store';
import { SESION_PRUEBA } from '../../../core/testing';
import { aFechaLocal, sumarDias } from '../../../core/utils/fechas';
import { InventarioListComponent } from './inventario-list.component';

const ITEM: ItemAlmacen = {
  almacenId: 'a-1',
  ingredienteId: 1,
  nombreIngrediente: 'huevo',
  imagenUrl: '',
  categoria: 'Lácteos y Huevos',
  cantidadEnGramosOMl: 180,
  esPerecedero: true,
  fechaCaducidad: null,
  estaVencido: false
};

describe('InventarioListComponent', () => {
  let listarPorUsuario: ReturnType<typeof vi.fn>;
  let editar: ReturnType<typeof vi.fn>;
  let eliminar: ReturnType<typeof vi.fn>;
  let notificacion: { exito: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn>; aviso: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.clear();
    listarPorUsuario = vi.fn();
    editar = vi.fn();
    eliminar = vi.fn();
    notificacion = { exito: vi.fn(), error: vi.fn(), aviso: vi.fn() };
    TestBed.configureTestingModule({
      imports: [InventarioListComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: AlmacenService, useValue: { listarPorUsuario, editar, eliminar } },
        { provide: NotificacionService, useValue: notificacion }
      ]
    });
  });

  const crear = () => {
    const fixture = TestBed.createComponent(InventarioListComponent);
    fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  it('sin sesión muestra error y no llama a la API', () => {
    const componente = crear();
    expect(componente.mensajeError()).toBe('Sesión inválida.');
    expect(listarPorUsuario).not.toHaveBeenCalled();
  });

  it('carga la despensa del usuario de la sesión', () => {
    TestBed.inject(AuthStore).setUsuario(SESION_PRUEBA);
    listarPorUsuario.mockReturnValue(of([ITEM]));

    const componente = crear();

    expect(listarPorUsuario).toHaveBeenCalledWith('u-1');
    expect(componente.items()).toEqual([ITEM]);
  });

  it('muestra el mensaje de la API si falla', () => {
    TestBed.inject(AuthStore).setUsuario(SESION_PRUEBA);
    listarPorUsuario.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500, error: { message: 'Error al obtener la despensa.' } })));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(crear().mensajeError()).toBe('Error al obtener la despensa.');
  });

  it('colorea la caducidad según la urgencia', () => {
    TestBed.inject(AuthStore).setUsuario(SESION_PRUEBA);
    listarPorUsuario.mockReturnValue(of([]));
    const componente = crear();
    const enDias = (d: number) => aFechaLocal(sumarDias(new Date(), d));

    expect(componente.colorCaducidad(null)).toBe('medium');
    expect(componente.colorCaducidad(enDias(-2))).toBe('danger');
    expect(componente.colorCaducidad(enDias(2))).toBe('warning');
    expect(componente.colorCaducidad(enDias(10))).toBe('success');
  });

  it('describe la caducidad en días de calendario', () => {
    TestBed.inject(AuthStore).setUsuario(SESION_PRUEBA);
    listarPorUsuario.mockReturnValue(of([]));
    const componente = crear();
    const enDias = (d: number) => aFechaLocal(sumarDias(new Date(), d));

    expect(componente.textoCaducidad(null)).toBe('');
    expect(componente.textoCaducidad(enDias(-3))).toBe('Venció hace 3 días');
    expect(componente.textoCaducidad(enDias(-1))).toBe('Venció ayer');
    expect(componente.textoCaducidad(enDias(0))).toBe('Vence hoy');
    expect(componente.textoCaducidad(enDias(1))).toBe('Vence mañana');
    expect(componente.textoCaducidad(enDias(5))).toBe('Vence en 5 días');
    // La API envía la fecha sin zona: "T00:00:00" no debe correrse al día anterior.
    expect(componente.textoCaducidad(`${enDias(0)}T00:00:00`)).toBe('Vence hoy');
  });

  it('elimina de forma optimista y revierte si la API falla', () => {
    TestBed.inject(AuthStore).setUsuario(SESION_PRUEBA);
    listarPorUsuario.mockReturnValue(of([ITEM]));
    const componente = crear();

    eliminar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    componente.eliminar(ITEM);
    expect(eliminar).toHaveBeenCalledWith('u-1', 'a-1');
    expect(componente.items()).toEqual([ITEM]);
    expect(notificacion.error).toHaveBeenCalled();

    eliminar.mockReturnValue(of(undefined));
    componente.eliminar(ITEM);
    expect(componente.items()).toEqual([]);
    expect(notificacion.exito).toHaveBeenCalled();
  });

  it('guarda la edición y recarga la despensa', () => {
    TestBed.inject(AuthStore).setUsuario(SESION_PRUEBA);
    listarPorUsuario.mockReturnValue(of([ITEM]));
    const componente = crear();
    editar.mockReturnValue(of(undefined));

    const datos = { cantidadEnGramosOMl: 60, esPerecedero: true, fechaCaducidad: '2026-12-10' };
    componente.guardarEdicion(ITEM, datos);

    expect(editar).toHaveBeenCalledWith('u-1', 'a-1', datos);
    expect(listarPorUsuario).toHaveBeenCalledTimes(2);
  });

  it('separa la despensa en secciones', () => {
    TestBed.inject(AuthStore).setUsuario(SESION_PRUEBA);
    const enDias = (d: number) => aFechaLocal(sumarDias(new Date(), d));
    listarPorUsuario.mockReturnValue(
      of([
        { ...ITEM, almacenId: 'v', fechaCaducidad: enDias(-1) },
        { ...ITEM, almacenId: 'p', fechaCaducidad: enDias(1) },
        { ...ITEM, almacenId: 'r', fechaCaducidad: enDias(20) }
      ])
    );
    const fixture = TestBed.createComponent(InventarioListComponent);
    fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-test="seccion-vencidos"]')?.textContent).toContain('Vencidos (1)');
    expect(el.querySelector('[data-test="seccion-por-vencer"]')?.textContent).toContain('Por vencer (1)');
    expect(el.querySelectorAll('[data-test="item-despensa"]').length).toBe(3);
  });
});
