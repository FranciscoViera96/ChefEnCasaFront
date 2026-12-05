import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { AlertController, ModalController, provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { RecetaDetalle } from '../../../core/models';
import { ListaCompraService } from '../../../core/services/lista-compra/lista-compra.service';
import { CocinaService } from '../../../core/services/cocina/cocina.service';
import { RecetaService } from '../../../core/services/receta/receta.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { AuthStore } from '../../../core/store/auth.store';
import { SESION_PRUEBA } from '../../../core/testing';
import { PorcionesConsumidasComponent } from './porciones-consumidas/porciones-consumidas.component';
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
  let modales: { component: unknown; componentProps: Record<string, unknown> }[];
  let resultadoModal: unknown;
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
        {
          provide: ModalController,
          useValue: {
            create: vi.fn(async (opciones: { component: unknown; componentProps: Record<string, unknown> }) => {
              modales.push(opciones);
              return { present: vi.fn(), onDidDismiss: vi.fn(async () => ({ data: resultadoModal })) };
            })
          }
        },
        {
          provide: AlertController,
          useValue: {
            create: vi.fn(async (opciones: { header?: string; buttons?: unknown[] }) => {
              alertas.push(opciones);
              return { present: vi.fn(), onDidDismiss: vi.fn(async () => ({})) };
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
    modales = [];
    resultadoModal = undefined;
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

    it('después de cocinar pregunta cuántas porciones se comieron, con la opción 0', async () => {
      obtenerPorId.mockReturnValue(of(DETALLE));
      cocina.preparar.mockReturnValue(of({ mensaje: 'ok', puntosObtenidos: 10, resumenInventario: [] }));
      const componente = crear('7');
      marcarTodo(componente);

      await componente.completarReceta();
      confirmar();
      await vi.waitFor(() => expect(modales).toHaveLength(1));

      expect(alertas.at(-1)?.header).toBe('¡Receta completada! 🎉');
      expect(modales[0].component).toBe(PorcionesConsumidasComponent);
      expect(modales[0].componentProps).toEqual({ receta: expect.objectContaining({ recetaId: 7 }), despuesDeCocinar: true });
    });

    it('al anotar desde la receta abre el selector sin el 0 y avisa lo anotado', async () => {
      obtenerPorId.mockReturnValue(of(DETALLE));
      resultadoModal = { registrado: true, porciones: 2, calorias: 600, tipoComida: 'Cena' };
      const componente = crear('7');

      await componente.anotarEnDiario();

      expect(modales[0].componentProps['despuesDeCocinar']).toBe(false);
      expect(notificacion.conAccion).toHaveBeenCalledWith('Anotamos 2 porciones (600 kcal) en tu cena.', 'Ver diario', expect.any(Function));
      expect(componente.anotando()).toBe(false);
    });

    it('si elige 0 o cierra el selector no avisa nada', async () => {
      obtenerPorId.mockReturnValue(of(DETALLE));
      resultadoModal = { registrado: false, porciones: 0 };
      const componente = crear('7');

      await componente.anotarEnDiario(true);
      expect(notificacion.conAccion).not.toHaveBeenCalled();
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
