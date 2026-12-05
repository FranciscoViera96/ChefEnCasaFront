import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SegmentCustomEvent, provideIonicAngular } from '@ionic/angular/standalone';
import { of } from 'rxjs';

import { HistorialCalorias } from '../../../core/models';
import { DiarioService } from '../../../core/services/diario/diario.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { SESION_PRUEBA } from '../../../core/testing';
import { rangoHistorial } from '../../../core/utils/diario';
import { ProgresoComponent } from './progreso.component';

const HISTORIAL: HistorialCalorias = {
  agrupacion: 'dia',
  metaCalorias: 1800,
  caloriasMantencion: 2300,
  puntos: [
    { inicio: '2026-12-04', caloriasTotales: 1600, diasRegistrados: 1, promedioDiario: 1600, promedioProteinas: 0, promedioCarbohidratos: 0, promedioGrasas: 0 },
    { inicio: '2026-12-05', caloriasTotales: 2000, diasRegistrados: 1, promedioDiario: 2000, promedioProteinas: 0, promedioCarbohidratos: 0, promedioGrasas: 0 }
  ]
};

describe('ProgresoComponent', () => {
  let servicio: Record<'historialCalorias' | 'historialPeso' | 'registrarPeso', ReturnType<typeof vi.fn>>;
  let notificacion: { exito: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn>; aviso: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.setItem('chef_sesion', JSON.stringify(SESION_PRUEBA));
    servicio = {
      historialCalorias: vi.fn().mockReturnValue(of(HISTORIAL)),
      historialPeso: vi.fn().mockReturnValue(
        of([
          { historialPesoId: 1, peso: 70, fechaRegistro: '2026-12-01T08:00:00' },
          { historialPesoId: 2, peso: 69.2, fechaRegistro: '2026-12-05T08:00:00' }
        ])
      ),
      registrarPeso: vi.fn().mockReturnValue(of({ message: 'ok' }))
    };
    notificacion = { exito: vi.fn(), error: vi.fn(), aviso: vi.fn() };
    TestBed.configureTestingModule({
      imports: [ProgresoComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: DiarioService, useValue: servicio },
        { provide: NotificacionService, useValue: notificacion }
      ]
    });
  });

  afterEach(() => localStorage.clear());

  const crear = () => {
    const fixture = TestBed.createComponent(ProgresoComponent);
    fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();
    return fixture;
  };

  it('carga la semana con el promedio, los días en meta y el peso', () => {
    const fixture = crear();
    const { desde, hasta } = rangoHistorial('semana');
    expect(servicio.historialCalorias).toHaveBeenCalledWith('u-1', desde, hasta, 'dia');
    expect(servicio.historialPeso).toHaveBeenCalledWith('u-1', desde, hasta);

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-test="resumen-calorias"]')?.textContent?.replace(/\s+/g, ' ')).toContain(
      'Promedio 1.800 kcal al día · 1 de 2 días dentro de tu meta'
    );
    expect(el.querySelector('[data-test="resumen-peso"]')?.textContent?.replace(/\s+/g, ' ')).toContain('69,2 kg · -0,8 kg en el período');
    expect(fixture.componentInstance.referencias().map((r) => r.etiqueta)).toEqual(['Meta', 'Máximo']);
    expect(el.querySelectorAll('app-grafico-barras [data-test="franja"]').length).toBe(2);
    expect(el.querySelectorAll('app-grafico-linea circle').length).toBe(2);
  });

  it('cambia al año agrupando por mes', () => {
    const c = crear().componentInstance;
    c.cambiarPeriodo({ detail: { value: 'anio' } } as SegmentCustomEvent);
    expect(servicio.historialCalorias).toHaveBeenLastCalledWith('u-1', rangoHistorial('anio').desde, expect.any(String), 'mes');
  });

  it('muestra estados vacíos', () => {
    servicio.historialCalorias.mockReturnValue(of({ ...HISTORIAL, puntos: HISTORIAL.puntos.map((p) => ({ ...p, diasRegistrados: 0 })) }));
    servicio.historialPeso.mockReturnValue(of([]));
    const el = crear().nativeElement as HTMLElement;
    expect(el.querySelector('[data-test="sin-calorias"]')).not.toBeNull();
    expect(el.querySelector('[data-test="sin-peso"]')).not.toBeNull();
  });

  it('registra el peso redondeado a un decimal y recarga', () => {
    const c = crear().componentInstance;
    c.registrarPeso(68.46);
    expect(servicio.registrarPeso).toHaveBeenCalledWith('u-1', 68.5, expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/));
    expect(servicio.historialPeso).toHaveBeenCalledTimes(2);
  });
});
