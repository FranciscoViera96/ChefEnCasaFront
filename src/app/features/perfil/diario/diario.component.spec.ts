import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { Consumo, ResumenDiario } from '../../../core/models';
import { DiarioService } from '../../../core/services/diario/diario.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { SESION_PRUEBA } from '../../../core/testing';
import { aFechaLocal, sumarDias } from '../../../core/utils/fechas';
import { DiarioComponent } from './diario.component';

const RESUMEN: ResumenDiario = {
  fecha: '2026-12-05',
  totalCalorias: 1950,
  totalProteinas: 80,
  totalCarbohidratos: 200,
  totalGrasas: 70,
  caloriasRestantes: -150,
  tienePerfil: true,
  metaCalorias: 1800,
  caloriasMantencion: 2300,
  objetivoProteinas: 110,
  objetivoCarbohidratos: 220,
  objetivoGrasas: 50
};

const consumo = (id: number, tipoComida: Consumo['tipoComida'], calorias: number): Consumo => ({
  consumoId: id,
  tipoComida,
  recetaId: null,
  tituloReceta: null,
  imagenUrlReceta: null,
  descripcionManual: `comida ${id}`,
  calorias,
  proteinas: 10,
  carbohidratos: 20,
  grasas: 5,
  fechaConsumo: '2026-12-05T12:00:00'
});

describe('DiarioComponent', () => {
  let servicio: Record<'resumenDiario' | 'listarConsumos' | 'eliminarConsumo', ReturnType<typeof vi.fn>>;
  let notificacion: { exito: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.setItem('chef_sesion', JSON.stringify(SESION_PRUEBA));
    servicio = {
      resumenDiario: vi.fn().mockReturnValue(of(RESUMEN)),
      listarConsumos: vi.fn().mockReturnValue(of([consumo(1, 'Cena', 1200), consumo(2, 'Desayuno', 750)])),
      eliminarConsumo: vi.fn().mockReturnValue(of(undefined))
    };
    notificacion = { exito: vi.fn(), error: vi.fn() };
    TestBed.configureTestingModule({
      imports: [DiarioComponent],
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
    const fixture = TestBed.createComponent(DiarioComponent);
    fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();
    return fixture;
  };

  it('muestra el día con las comidas agrupadas y el estado de las calorías', () => {
    const fixture = crear();
    const hoy = aFechaLocal(new Date());
    expect(servicio.resumenDiario).toHaveBeenCalledWith('u-1', hoy);
    expect(servicio.listarConsumos).toHaveBeenCalledWith('u-1', hoy);

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-test="titulo-dia"]')?.textContent?.trim()).toBe('Hoy');
    expect(el.querySelector('[data-test="estado-calorias"]')?.textContent).toContain('150 kcal sobre tu meta, bajo tu máximo');
    expect(fixture.componentInstance.grupos().map((g) => g.tipo)).toEqual(['Desayuno', 'Cena']);
    expect(el.querySelectorAll('[data-test="consumo"]').length).toBe(2);
  });

  it('navega a días anteriores pero no al futuro', () => {
    const c = crear().componentInstance;
    c.cambiarDia(1);
    expect(c.dia()).toBe(aFechaLocal(new Date()));

    c.cambiarDia(-1);
    expect(c.dia()).toBe(aFechaLocal(sumarDias(new Date(), -1)));
    expect(c.tituloDia()).toBe('Ayer');
    expect(servicio.listarConsumos).toHaveBeenLastCalledWith('u-1', c.dia());
  });

  it('elimina una comida y recarga los totales; revierte si falla', () => {
    const c = crear().componentInstance;
    c.eliminar(c.consumos()[0]);
    expect(servicio.eliminarConsumo).toHaveBeenCalledWith('u-1', 1);
    expect(servicio.resumenDiario).toHaveBeenCalledTimes(2);

    servicio.eliminarConsumo.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    const antes = c.consumos();
    c.eliminar(antes[0]);
    expect(c.consumos()).toEqual(antes);
    expect(notificacion.error).toHaveBeenCalled();
  });

  it('invita a completar el perfil si usa la meta por defecto', () => {
    servicio.resumenDiario.mockReturnValue(of({ ...RESUMEN, tienePerfil: false, metaCalorias: 2000 }));
    servicio.listarConsumos.mockReturnValue(of([]));
    const el = crear().nativeElement as HTMLElement;
    expect(el.querySelector('[data-test="sin-perfil"]')?.textContent).toContain('2000 kcal');
    expect(el.querySelector('[data-test="diario-vacio"]')).not.toBeNull();
  });

  it('muestra el error de la API', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    servicio.resumenDiario.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500, error: { message: 'Falló' } })));
    expect(crear().componentInstance.mensajeError()).toBe('Falló');
  });
});
