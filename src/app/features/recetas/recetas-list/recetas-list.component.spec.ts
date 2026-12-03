import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { InfiniteScrollCustomEvent, SearchbarCustomEvent, provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { RecetaResumen, RespuestaPaginada } from '../../../core/models';
import { PerfilSalud } from '../../../core/models';
import { RecetaService } from '../../../core/services/receta/receta.service';
import { SaludService } from '../../../core/services/salud/salud.service';
import { SESION_PRUEBA } from '../../../core/testing';
import { RecetasListComponent } from './recetas-list.component';

const receta = (id: number): RecetaResumen => ({
  recetaId: id,
  titulo: `Receta ${id}`,
  imagenUrl: '',
  tiempoMinutos: 20,
  calorias: 100,
  esVegano: false,
  esVegetariano: false,
  cantidadLikes: 0
});

const pagina = (ids: number[], paginaActual: number, totalPaginas: number): RespuestaPaginada<RecetaResumen> => ({
  data: ids.map(receta),
  totalRegistros: ids.length,
  paginaActual,
  totalPaginas
});

describe('RecetasListComponent', () => {
  let obtenerRecetas: ReturnType<typeof vi.fn>;
  let obtenerSalud: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.setItem('chef_sesion', JSON.stringify(SESION_PRUEBA));
    obtenerRecetas = vi.fn();
    obtenerSalud = vi.fn().mockReturnValue(of(null));
    TestBed.configureTestingModule({
      imports: [RecetasListComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: RecetaService, useValue: { obtenerRecetas } },
        { provide: SaludService, useValue: { obtenerPerfil: obtenerSalud } }
      ]
    });
  });

  afterEach(() => localStorage.clear());

  const crear = () => {
    const fixture = TestBed.createComponent(RecetasListComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  it('carga la primera página al iniciar', () => {
    obtenerRecetas.mockReturnValue(of(pagina([1, 2], 1, 3)));
    const componente = crear();

    expect(obtenerRecetas).toHaveBeenCalledWith(1, 20, '', 'u-1');
    expect(componente.recetas().map((r) => r.recetaId)).toEqual([1, 2]);
    expect(componente.hayMasRecetas()).toBe(true);
    expect(componente.cargando()).toBe(false);
  });

  it('agrega la página siguiente y detecta el final', () => {
    obtenerRecetas.mockReturnValueOnce(of(pagina([1], 1, 2))).mockReturnValueOnce(of(pagina([2], 2, 2)));
    const componente = crear();
    const complete = vi.fn();

    componente.cargarMasRecetas({ target: { complete } } as unknown as InfiniteScrollCustomEvent);

    expect(obtenerRecetas).toHaveBeenLastCalledWith(2, 20, '', 'u-1');
    expect(componente.recetas().map((r) => r.recetaId)).toEqual([1, 2]);
    expect(componente.hayMasRecetas()).toBe(false);
    expect(complete).toHaveBeenCalled();
  });

  it('una búsqueda nueva reinicia el listado', () => {
    obtenerRecetas.mockReturnValueOnce(of(pagina([1, 2], 1, 5))).mockReturnValueOnce(of(pagina([9], 1, 1)));
    const componente = crear();

    componente.buscarReceta({ detail: { value: 'pollo' } } as SearchbarCustomEvent);

    expect(obtenerRecetas).toHaveBeenLastCalledWith(1, 20, 'pollo', 'u-1');
    expect(componente.recetas().map((r) => r.recetaId)).toEqual([9]);
  });

  it('si la primera página falla muestra el error y permite reintentar', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    obtenerRecetas
      .mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500, error: { message: 'Servidor caído' } })))
      .mockReturnValueOnce(of(pagina([1], 1, 1)));
    const componente = crear();

    expect(componente.mensajeError()).toBe('Servidor caído');
    expect(componente.cargando()).toBe(false);

    componente.reiniciar();
    expect(componente.mensajeError()).toBeNull();
    expect(componente.recetas().map((r) => r.recetaId)).toEqual([1]);
  });

  it('si falla una página siguiente no avanza y el próximo scroll la reintenta', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    obtenerRecetas
      .mockReturnValueOnce(of(pagina([1], 1, 3)))
      .mockReturnValueOnce(throwError(() => new Error('x')))
      .mockReturnValueOnce(of(pagina([2], 2, 3)));
    const componente = crear();
    const evento = { target: { complete: vi.fn() } } as unknown as InfiniteScrollCustomEvent;

    componente.cargarMasRecetas(evento);
    expect(componente.mensajeError()).toBeNull();
    expect(componente.recetas().length).toBe(1);

    componente.cargarMasRecetas(evento);
    expect(obtenerRecetas).toHaveBeenLastCalledWith(2, 20, '', 'u-1');
    expect(componente.recetas().map((r) => r.recetaId)).toEqual([1, 2]);
  });

  it('una búsqueda sin resultados deja la lista vacía y sin más páginas', () => {
    obtenerRecetas.mockReturnValueOnce(of(pagina([1], 1, 1))).mockReturnValueOnce(of(pagina([], 1, 0)));
    const componente = crear();

    componente.buscarReceta({ detail: { value: '  zzz  ' } } as SearchbarCustomEvent);

    expect(obtenerRecetas).toHaveBeenLastCalledWith(1, 20, 'zzz', 'u-1');
    expect(componente.recetas()).toEqual([]);
    expect(componente.hayMasRecetas()).toBe(false);
  });

  describe('filtros de salud', () => {
    const salud = (cambios: Partial<PerfilSalud> = {}) =>
      ({ esVegano: true, esVegetariano: true, esCeliaco: false, intoleranteLactosa: false, alergias: [], ...cambios }) as PerfilSalud;

    it('muestra los filtros que aplica la API sin recargar la primera vez', () => {
      obtenerRecetas.mockReturnValue(of(pagina([1], 1, 1)));
      obtenerSalud.mockReturnValue(of(salud()));
      const componente = crear();

      componente.ionViewWillEnter();

      expect(componente.filtrosSalud()).toBe('Vegana');
      expect(obtenerRecetas).toHaveBeenCalledTimes(1);
    });

    it('recarga el listado si el usuario cambió su dieta o alergias', () => {
      obtenerRecetas.mockReturnValue(of(pagina([1], 1, 1)));
      obtenerSalud.mockReturnValueOnce(of(salud())).mockReturnValueOnce(of(salud())).mockReturnValueOnce(
        of(salud({ alergias: [{ ingredienteId: 3, nombreIngrediente: 'Maní' }] }))
      );
      const componente = crear();

      componente.ionViewWillEnter();
      componente.ionViewWillEnter(); // sin cambios
      expect(obtenerRecetas).toHaveBeenCalledTimes(1);

      componente.ionViewWillEnter(); // agregó una alergia
      expect(obtenerRecetas).toHaveBeenCalledTimes(2);
      expect(componente.filtrosSalud()).toBe('Vegana · 1 alergia');
    });

    it('sin perfil de salud no muestra filtros', () => {
      obtenerRecetas.mockReturnValue(of(pagina([1], 1, 1)));
      const componente = crear();
      componente.ionViewWillEnter();
      expect(componente.filtrosSalud()).toBe('');
    });
  });
});
