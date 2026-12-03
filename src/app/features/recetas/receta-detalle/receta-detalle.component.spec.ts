import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { RecetaDetalle } from '../../../core/models';
import { RecetaService } from '../../../core/services/receta/receta.service';
import { RecetaDetalleComponent } from './receta-detalle.component';

const DETALLE: RecetaDetalle = {
  recetaId: 7,
  titulo: 'Tortilla',
  resumen: '',
  instrucciones: 'Batir huevos.\nFreír.',
  imagenUrl: '',
  tiempoMinutos: 90,
  porciones: 2,
  calorias: 300,
  carbohidratos: 10,
  proteinas: 12,
  grasas: 8,
  esVegetariano: true,
  esVegano: false,
  esSinGluten: true,
  esSinLacteos: true,
  ingredientes: []
};

describe('RecetaDetalleComponent', () => {
  let obtenerPorId: ReturnType<typeof vi.fn>;

  const crear = (id: string) => {
    TestBed.configureTestingModule({
      imports: [RecetaDetalleComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: RecetaService, useValue: { obtenerPorId } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id }) } } }
      ]
    });
    const fixture = TestBed.createComponent(RecetaDetalleComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  beforeEach(() => (obtenerPorId = vi.fn()));

  it('rechaza un id inválido sin llamar a la API', () => {
    const componente = crear('abc');
    expect(componente.mensajeError()).toBe('Receta inválida.');
    expect(obtenerPorId).not.toHaveBeenCalled();
  });

  it('carga la receta y separa los pasos', () => {
    obtenerPorId.mockReturnValue(of(DETALLE));
    const componente = crear('7');

    expect(obtenerPorId).toHaveBeenCalledWith(7);
    expect(componente.pasos()).toEqual(['Batir huevos.', 'Freír.']);
    expect(componente.dificultad()).toBe('Media');
    expect(componente.etiquetaDieta()).toBe('Vegetariano');
  });

  it('calcula el progreso al marcar pasos', () => {
    obtenerPorId.mockReturnValue(of(DETALLE));
    const componente = crear('7');

    componente.togglePaso(0);
    expect(componente.progreso()).toBe(0.5);
    expect(componente.puedeCompletar()).toBe(false);

    componente.togglePaso(1);
    expect(componente.puedeCompletar()).toBe(true);

    componente.togglePaso(1);
    expect(componente.pasosHechos()).toBe(1);
  });

  it('muestra un error si la API falla', () => {
    obtenerPorId.mockReturnValue(throwError(() => new Error('x')));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const componente = crear('7');

    expect(componente.mensajeError()).toContain('No pudimos cargar');
    expect(componente.cargando()).toBe(false);
  });
});
