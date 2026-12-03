import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ModalController, provideIonicAngular } from '@ionic/angular/standalone';
import { Subject, of, throwError } from 'rxjs';

import { Ingrediente } from '../../../core/models';
import { AlmacenService } from '../../../core/services/almacen/almacen.service';
import { CatalogoService } from '../../../core/services/catalogo/catalogo.service';
import { IngredienteService } from '../../../core/services/ingrediente/ingrediente.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { SESION_PRUEBA } from '../../../core/testing';
import { AgregarIngredienteComponent } from './agregar-ingrediente.component';

const ingrediente = (id: number, nombre: string, categoria: string, dias: number | null = 7): Ingrediente => ({
  ingredienteId: id,
  nombreEspanol: nombre,
  nombreOriginal: nombre,
  imagenUrl: '',
  categoria,
  diasVidaUtilEstimada: dias
});

const TOMATE = ingrediente(1, 'Tomate', 'Frutas y Verduras');
const TOMILLO = ingrediente(2, 'Tomillo', 'Especias');
const ARROZ = ingrediente(3, 'Arroz', 'Cereales y Pastas', 365);

const evento = (value: string) => ({ detail: { value } }) as unknown as Event;

describe('AgregarIngredienteComponent', () => {
  let ingredientes: { buscar: ReturnType<typeof vi.fn>; obtenerPorCategoria: ReturnType<typeof vi.fn> };
  let almacen: { agregarLista: ReturnType<typeof vi.fn> };
  let notificacion: Record<'exito' | 'error' | 'aviso', ReturnType<typeof vi.fn>>;
  let dismiss: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.setItem('chef_sesion', JSON.stringify(SESION_PRUEBA));
    ingredientes = { buscar: vi.fn(() => of([TOMATE, TOMILLO])), obtenerPorCategoria: vi.fn(() => of([ARROZ])) };
    almacen = { agregarLista: vi.fn(() => of({})) };
    notificacion = { exito: vi.fn(), error: vi.fn(), aviso: vi.fn() };
    dismiss = vi.fn();

    TestBed.configureTestingModule({
      imports: [AgregarIngredienteComponent],
      providers: [
        provideIonicAngular(),
        { provide: ModalController, useValue: { dismiss } },
        { provide: IngredienteService, useValue: ingredientes },
        { provide: AlmacenService, useValue: almacen },
        { provide: NotificacionService, useValue: notificacion },
        {
          provide: CatalogoService,
          useValue: {
            obtenerCategoriasIngrediente: () => of(['Frutas y Verduras', 'Especias']),
            obtenerUnidadesMedida: () => of(['Gramos', 'Unidades', 'Manojos'])
          }
        }
      ]
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  const crear = () => {
    const fixture = TestBed.createComponent(AgregarIngredienteComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  describe('búsqueda', () => {
    it('espera a que el usuario deje de escribir y busca una sola vez', () => {
      const c = crear();
      c.onBuscar(evento('to'));
      c.onBuscar(evento('tom'));
      vi.advanceTimersByTime(399);
      expect(ingredientes.buscar).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1);
      expect(ingredientes.buscar).toHaveBeenCalledTimes(1);
      expect(ingredientes.buscar).toHaveBeenCalledWith('tom', 30);
      expect(c.resultados()).toEqual([TOMATE, TOMILLO]);
    });

    it('con menos de 2 letras no consulta la API y explica por qué', () => {
      const c = crear();
      c.onBuscar(evento('t'));
      vi.advanceTimersByTime(400);

      expect(ingredientes.buscar).not.toHaveBeenCalled();
      expect(c.resultados()).toEqual([]);
      expect(c.ayudaBusqueda).toContain('al menos 2');
    });

    it('la categoría sola lista por categoría al instante', () => {
      const c = crear();
      c.onCambiarCategoria(evento('Cereales y Pastas'));
      vi.advanceTimersByTime(0);

      expect(ingredientes.obtenerPorCategoria).toHaveBeenCalledWith('Cereales y Pastas', 50);
      expect(c.resultados()).toEqual([ARROZ]);
    });

    it('texto y categoría se combinan', () => {
      const c = crear();
      c.onBuscar(evento('tom'));
      c.onCambiarCategoria(evento('Especias'));
      vi.advanceTimersByTime(0);

      expect(ingredientes.buscar).toHaveBeenCalledTimes(1);
      expect(c.resultados()).toEqual([TOMILLO]);
    });

    it('descarta la respuesta de una búsqueda anterior', () => {
      const lenta = new Subject<Ingrediente[]>();
      ingredientes.buscar.mockReturnValueOnce(lenta).mockReturnValueOnce(of([TOMILLO]));
      const c = crear();

      c.onBuscar(evento('tom'));
      vi.advanceTimersByTime(400);
      c.onBuscar(evento('tomi'));
      vi.advanceTimersByTime(400);
      lenta.next([TOMATE]);

      expect(c.resultados()).toEqual([TOMILLO]);
    });

    it('un error no rompe el buscador: la siguiente búsqueda funciona', () => {
      ingredientes.buscar
        .mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 })))
        .mockReturnValueOnce(of([TOMATE]));
      const c = crear();

      c.onBuscar(evento('tom'));
      vi.advanceTimersByTime(400);
      expect(c.errorBusqueda()).toContain('No pudimos buscar');
      expect(c.buscando()).toBe(false);

      c.onBuscar(evento('tom'));
      vi.advanceTimersByTime(400);
      expect(c.errorBusqueda()).toBeNull();
      expect(c.resultados()).toEqual([TOMATE]);
    });

    it('limpiar filtros vacía los resultados', () => {
      const c = crear();
      c.onBuscar(evento('tom'));
      vi.advanceTimersByTime(400);
      c.limpiarFiltros();
      vi.advanceTimersByTime(0);

      expect(c.resultados()).toEqual([]);
      expect(c.ayudaBusqueda).toContain('Escribe en el buscador');
    });
  });

  describe('borradores y guardado', () => {
    it('sugiere unidades para frutas y verduras, gramos para el resto, y no duplica', () => {
      const c = crear();
      c.agregarBorrador(TOMATE);
      c.agregarBorrador(ARROZ);
      c.agregarBorrador(TOMATE);

      expect(c.borradores().map((b) => b.unidadDeMedida)).toEqual(['Unidades', 'Gramos']);
      expect(c.borradores().map((b) => b.esPerecedero)).toEqual([true, false]);
      expect(c.borradores()[0].fechaCaducidad).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(notificacion.aviso).toHaveBeenCalledWith('Ya está en la lista');
    });

    it('guarda la fecha elegida tal cual y traduce la unidad para la API', () => {
      const c = crear();
      c.agregarBorrador(TOMATE);
      c.agregarBorrador(ARROZ);
      c.onCambiarCantidad(c.borradores()[0], evento('3'));
      c.onCambiarFecha(c.borradores()[0], evento('2026-12-24'));

      c.guardar();

      expect(almacen.agregarLista).toHaveBeenCalledWith([
        { usuarioId: 'u-1', ingredienteId: 1, cantidad: 3, unidadDeMedida: 'unidad', esPerecedero: true, fechaCaducidad: '2026-12-24' },
        { usuarioId: 'u-1', ingredienteId: 3, cantidad: 1, unidadDeMedida: 'Gramos', esPerecedero: false, fechaCaducidad: null }
      ]);
      expect(dismiss).toHaveBeenCalledWith({ actualizado: true });
    });

    it('no guarda una lista vacía', () => {
      const c = crear();
      c.guardar();
      expect(almacen.agregarLista).not.toHaveBeenCalled();
      expect(notificacion.aviso).toHaveBeenCalled();
    });

    it('si la API falla muestra el error y no cierra', () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      almacen.agregarLista.mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 400, error: { message: 'Ingrediente no existe' } }))
      );
      const c = crear();
      c.agregarBorrador(ARROZ);
      c.guardar();

      expect(notificacion.error).toHaveBeenCalledWith('Ingrediente no existe');
      expect(c.guardando()).toBe(false);
      expect(dismiss).not.toHaveBeenCalled();
    });
  });
});
