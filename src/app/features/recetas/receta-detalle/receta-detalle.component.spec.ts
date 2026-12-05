import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { AlertController, provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { RecetaDetalle } from '../../../core/models';
import { DiarioService } from '../../../core/services/diario/diario.service';
import { ListaCompraService } from '../../../core/services/lista-compra/lista-compra.service';
import { CocinaService } from '../../../core/services/cocina/cocina.service';
import { RecetaService } from '../../../core/services/receta/receta.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { AuthStore } from '../../../core/store/auth.store';
import { SESION_PRUEBA } from '../../../core/testing';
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
  let cocina: { preparar: ReturnType<typeof vi.fn>; evaluarFaltantes: ReturnType<typeof vi.fn> };
  let notificacion: { error: ReturnType<typeof vi.fn>; conAccion: ReturnType<typeof vi.fn> };
  let listaCompra: { agregarFaltantes: ReturnType<typeof vi.fn> };
  let diario: { registrarConsumo: ReturnType<typeof vi.fn> };
  let alertas: { header?: string; buttons?: unknown[] }[];

  const crear = (id: string) => {
    TestBed.configureTestingModule({
      imports: [RecetaDetalleComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: RecetaService, useValue: { obtenerPorId } },
        { provide: CocinaService, useValue: cocina },
        { provide: NotificacionService, useValue: notificacion },
        { provide: ListaCompraService, useValue: listaCompra },
        { provide: DiarioService, useValue: diario },
        {
          provide: AlertController,
          useValue: {
            create: vi.fn(async (opciones: { header?: string; buttons?: unknown[] }) => {
              alertas.push(opciones);
              return { present: vi.fn() };
            })
          }
        },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id }) } } }
      ]
    });
    const fixture = TestBed.createComponent(RecetaDetalleComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  beforeEach(() => {
    localStorage.clear();
    obtenerPorId = vi.fn();
    cocina = { preparar: vi.fn(), evaluarFaltantes: vi.fn(() => of({ puedeCocinar: true, faltantes: [] })) };
    notificacion = { error: vi.fn(), conAccion: vi.fn() };
    listaCompra = { agregarFaltantes: vi.fn(() => of({ message: 'ok' })) };
    diario = { registrarConsumo: vi.fn(() => of({ message: 'ok', consumoId: 1, calorias: 300 })) };
    alertas = [];
  });

  /** Ejecuta el botón "Confirmar" de la última alerta creada. */
  const confirmar = () => {
    const boton = alertas.at(-1)!.buttons!.at(-1) as { handler: () => void };
    boton.handler();
  };

  const marcarTodo = (componente: RecetaDetalleComponent) =>
    componente.pasos().forEach((_, i) => componente.togglePaso(i));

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

  describe('con sesión iniciada', () => {
    beforeEach(() => localStorage.setItem('chef_sesion', JSON.stringify(SESION_PRUEBA)));

    it('evalúa la despensa y marca los ingredientes que faltan', () => {
      obtenerPorId.mockReturnValue(of(DETALLE));
      cocina.evaluarFaltantes.mockReturnValue(
        of({ puedeCocinar: false, faltantes: [{ ingredienteId: 3, nombre: 'Huevo', cantidadFaltanteGramos: 100 }] })
      );
      const componente = crear('7');

      expect(cocina.evaluarFaltantes).toHaveBeenCalledWith(7, 'u-1');
      expect(componente.idsFaltantes().has(3)).toBe(true);

      componente.registrarEnDiario('Cena');
      expect(diario.registrarConsumo).toHaveBeenCalledWith('u-1', expect.objectContaining({ tipoComida: 'Cena', recetaId: 7, porciones: 1 }));
      expect(notificacion.conAccion).toHaveBeenCalledWith('Anotamos 300 kcal en tu cena.', 'Ver diario', expect.any(Function));

      componente.agregarFaltantesALista();
      expect(listaCompra.agregarFaltantes).toHaveBeenCalledWith('u-1', [
        { ingredienteId: 3, nombre: 'Huevo', cantidadFaltanteGramos: 100 }
      ]);
      expect(notificacion.conAccion).toHaveBeenCalled();
    });

    it('si la evaluación falla la receta se muestra igual', () => {
      obtenerPorId.mockReturnValue(of(DETALLE));
      cocina.evaluarFaltantes.mockReturnValue(throwError(() => new Error('x')));
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const componente = crear('7');

      expect(componente.receta()?.titulo).toBe('Tortilla');
      expect(componente.evaluacion()).toBeNull();
    });

    it('al confirmar registra la preparación y suma los puntos', async () => {
      obtenerPorId.mockReturnValue(of(DETALLE));
      cocina.preparar.mockReturnValue(
        of({
          mensaje: 'Receta preparada',
          puntosObtenidos: 10,
          resumenInventario: [
            { ingrediente: 'Huevo', cantidadRequeridaGramos: 100, stockAnteriorGramos: 300, stockRestanteGramos: 200, lotesConsumidos: 1 }
          ]
        })
      );
      const componente = crear('7');
      marcarTodo(componente);

      await componente.completarReceta();
      confirmar();

      expect(cocina.preparar).toHaveBeenCalledWith({ usuarioId: 'u-1', recetaId: 7 });
      expect(componente.recetaCompletada()).toBe(true);
      expect(componente.puedeCompletar()).toBe(false);
      expect(TestBed.inject(AuthStore).usuario()?.puntos).toBe(20);
      expect(cocina.evaluarFaltantes).toHaveBeenCalledTimes(2); // se reevalúa la despensa
    });

    it('avisa en la confirmación cuando faltan ingredientes', async () => {
      obtenerPorId.mockReturnValue(of(DETALLE));
      cocina.evaluarFaltantes.mockReturnValue(
        of({ puedeCocinar: false, faltantes: [{ ingredienteId: 3, nombre: 'Huevo', cantidadFaltanteGramos: 100 }] })
      );
      const componente = crear('7');

      await componente.completarReceta();
      expect((alertas.at(-1) as { message?: string }).message).toContain('te faltan 1');
    });

    it('muestra el error de la API (p. ej. stock insuficiente) sin completar la receta', async () => {
      obtenerPorId.mockReturnValue(of(DETALLE));
      cocina.preparar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 400, error: { error: "Stock insuficiente de 'huevo'." } })));
      const componente = crear('7');
      marcarTodo(componente);

      await componente.completarReceta();
      confirmar();

      expect(notificacion.error).toHaveBeenCalledWith("Stock insuficiente de 'huevo'.");
      expect(componente.recetaCompletada()).toBe(false);
      expect(componente.cocinando()).toBe(false);
      expect(TestBed.inject(AuthStore).usuario()?.puntos).toBe(10);
    });
  });
});
