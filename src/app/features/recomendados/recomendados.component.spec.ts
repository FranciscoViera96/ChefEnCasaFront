import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { RecetaRecomendada, Recomendaciones } from '../../core/models';
import { ListaCompraService } from '../../core/services/lista-compra/lista-compra.service';
import { RecetaService } from '../../core/services/receta/receta.service';
import { NotificacionService } from '../../core/services/ui/notificacion.service';
import { SESION_PRUEBA } from '../../core/testing';
import { RecomendadosComponent } from './recomendados.component';

const receta = (id: number, cobertura: number, faltantes: RecetaRecomendada['faltantes'] = []): RecetaRecomendada => ({
  recetaId: id,
  titulo: `Receta ${id}`,
  imagenUrl: '',
  tiempoMinutos: 20,
  calorias: 300,
  esVegano: false,
  esVegetariano: true,
  cantidadLikes: 0,
  cobertura,
  puedeCocinarse: cobertura >= 100,
  ingredientesTotales: 3,
  ingredientesCompletos: 3 - faltantes.length,
  faltantes,
  ingredientesPorVencer: []
});

const cilantro = { ingredienteId: 7, nombre: 'cilantro', cantidadFaltanteGramos: 20 };
const DATOS: Recomendaciones = {
  umbralCobertura: 50,
  diasPorVencer: 3,
  recetas: [receta(1, 100), receta(2, 90, [cilantro]), receta(3, 60, [{ ...cilantro, cantidadFaltanteGramos: 10 }])]
};

describe('RecomendadosComponent', () => {
  let obtenerRecomendadas: ReturnType<typeof vi.fn>;
  let agregarFaltantes: ReturnType<typeof vi.fn>;
  let notificacion: { conAccion: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.setItem('chef_sesion', JSON.stringify(SESION_PRUEBA));
    obtenerRecomendadas = vi.fn().mockReturnValue(of(DATOS));
    agregarFaltantes = vi.fn().mockReturnValue(of({ message: 'ok' }));
    notificacion = { conAccion: vi.fn(), error: vi.fn() };
    TestBed.configureTestingModule({
      imports: [RecomendadosComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: RecetaService, useValue: { obtenerRecomendadas } },
        { provide: ListaCompraService, useValue: { agregarFaltantes } },
        { provide: NotificacionService, useValue: notificacion }
      ]
    });
  });

  afterEach(() => localStorage.clear());

  const crear = () => {
    const fixture = TestBed.createComponent(RecomendadosComponent);
    fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();
    return fixture;
  };

  it('separa las que se pueden cocinar de las que les falta poco', () => {
    const fixture = crear();
    const c = fixture.componentInstance;
    expect(obtenerRecomendadas).toHaveBeenCalledWith('u-1');
    expect(c.listas().map((r) => r.recetaId)).toEqual([1]);
    expect(c.casiListas().map((r) => r.recetaId)).toEqual([2, 3]);
    expect(fixture.nativeElement.querySelectorAll('[data-test="receta-recomendada"]').length).toBe(3);
  });

  it('agrega los faltantes de una receta a la lista', () => {
    const c = crear().componentInstance;
    c.agregarFaltantes(DATOS.recetas[1]);
    expect(agregarFaltantes).toHaveBeenCalledWith('u-1', [cilantro]);
    expect(notificacion.conAccion).toHaveBeenCalledWith('Agregamos 1 ingrediente a tu lista.', 'Ver lista', expect.any(Function));
    expect(c.agregando()).toBeNull();
  });

  it('agrega todos los faltantes sin repetir ingredientes', () => {
    const c = crear().componentInstance;
    c.agregarTodos();
    expect(agregarFaltantes).toHaveBeenCalledWith('u-1', [{ ...cilantro, cantidadFaltanteGramos: 30 }]);
  });

  it('el botón de la tarjeta no abre la receta', () => {
    const c = crear().componentInstance;
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const evento = new MouseEvent('click');
    const detener = vi.spyOn(evento, 'stopPropagation');
    c.agregarFaltantes(DATOS.recetas[1], evento);
    expect(detener).toHaveBeenCalled();
    expect(navegar).not.toHaveBeenCalled();
  });

  it('muestra el umbral cuando no hay recomendaciones', () => {
    obtenerRecomendadas.mockReturnValue(of({ ...DATOS, umbralCobertura: 70, recetas: [] }));
    const fixture = crear();
    expect(fixture.nativeElement.querySelector('[data-test="sin-recomendaciones"]').textContent).toContain('70%');
  });

  it('muestra el error de la API', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    obtenerRecomendadas.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500, error: { message: 'Falló' } })));
    expect(crear().componentInstance.mensajeError()).toBe('Falló');
  });

  it('avisa si no se pudo agregar a la lista', () => {
    agregarFaltantes.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    const c = crear().componentInstance;
    c.agregarTodos();
    expect(notificacion.error).toHaveBeenCalled();
    expect(c.agregando()).toBeNull();
  });
});
