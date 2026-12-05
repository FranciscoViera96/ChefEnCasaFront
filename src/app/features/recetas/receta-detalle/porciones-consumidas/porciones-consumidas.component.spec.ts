import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ModalController, provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { DiarioService } from '../../../../core/services/diario/diario.service';
import { NotificacionService } from '../../../../core/services/ui/notificacion.service';
import { SESION_PRUEBA } from '../../../../core/testing';
import { PorcionesConsumidasComponent, RecetaParaPorciones } from './porciones-consumidas.component';

const RECETA: RecetaParaPorciones = { recetaId: 7, titulo: 'Tortilla', porciones: 4, calorias: 300 };

describe('PorcionesConsumidasComponent', () => {
  let registrarConsumo: ReturnType<typeof vi.fn>;
  let dismiss: ReturnType<typeof vi.fn>;
  let notificacion: { error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.setItem('chef_sesion', JSON.stringify(SESION_PRUEBA));
    registrarConsumo = vi.fn().mockReturnValue(of({ message: 'ok', consumoId: 1, calorias: 600 }));
    dismiss = vi.fn().mockResolvedValue(true);
    notificacion = { error: vi.fn() };
    TestBed.configureTestingModule({
      imports: [PorcionesConsumidasComponent],
      providers: [
        provideIonicAngular(),
        { provide: DiarioService, useValue: { registrarConsumo } },
        { provide: ModalController, useValue: { dismiss } },
        { provide: NotificacionService, useValue: notificacion }
      ]
    });
  });

  afterEach(() => localStorage.clear());

  const crear = (despuesDeCocinar = true, receta = RECETA) => {
    const fixture = TestBed.createComponent(PorcionesConsumidasComponent);
    // Igual que Ionic con componentProps: asignación directa sobre la instancia.
    Object.assign(fixture.componentInstance, { receta, despuesDeCocinar });
    fixture.detectChanges();
    return { c: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  };

  const boton = (el: HTMLElement, porciones: number) =>
    el.querySelector<HTMLButtonElement>(`[data-test="porciones-${porciones}"]`)!;

  it('pregunta con botones 0, 1, 2, 3 y Todo, con las calorías aproximadas', () => {
    const { el } = crear();
    expect(el.querySelector('[data-test="pregunta-porciones"]')?.textContent).toContain('¿Cuántas porciones comiste?');
    const botones = [...el.querySelectorAll('[data-test^="porciones-"]')];
    const textos = botones.map((b) => [...b.querySelectorAll('span')].map((x) => x.textContent!.trim()).join(' '));
    expect(textos).toEqual(['0 No comí', '1 ≈ 300 kcal', '2 ≈ 600 kcal', '3 ≈ 900 kcal', 'Todo (4) ≈ 1200 kcal']);
    expect(botones.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Cero porciones, no comí',
      '1 porción, unas 300 kcal',
      '2 porciones, unas 600 kcal',
      '3 porciones, unas 900 kcal',
      'Toda la receta, 4 porciones, unas 1200 kcal'
    ]);
  });

  it('con 0 cierra sin anotar nada', () => {
    const { el } = crear();
    boton(el, 0).click();
    expect(registrarConsumo).not.toHaveBeenCalled();
    expect(dismiss).toHaveBeenCalledWith({ registrado: false, porciones: 0 });
  });

  it('anota las porciones elegidas en el tipo de comida elegido', () => {
    const { c, el } = crear();
    (el.querySelector('[data-test="tipo-Cena"]') as HTMLButtonElement).click();
    boton(el, 2).click();

    expect(registrarConsumo).toHaveBeenCalledWith('u-1', expect.objectContaining({ tipoComida: 'Cena', recetaId: 7, porciones: 2 }));
    expect(registrarConsumo.mock.calls[0][1].fechaLocal).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
    expect(dismiss).toHaveBeenCalledWith({ registrado: true, porciones: 2, calorias: 600, tipoComida: 'Cena' });
    expect(c.guardando()).toBeNull();
  });

  it('"Todo" anota todas las porciones de la receta', () => {
    const { el } = crear();
    boton(el, 4).click();
    expect(registrarConsumo).toHaveBeenCalledWith('u-1', expect.objectContaining({ porciones: 4 }));
  });

  it('al anotar sin haber cocinado no ofrece el 0', () => {
    const { el } = crear(false);
    expect(boton(el, 0)).toBeNull();
    expect(boton(el, 1)).not.toBeNull();
  });

  it('si falla muestra el error y deja el selector abierto', () => {
    registrarConsumo.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 400, error: { message: 'Receta no encontrada.' } })));
    const { c, el } = crear();
    boton(el, 1).click();
    expect(notificacion.error).toHaveBeenCalledWith('Receta no encontrada.');
    expect(dismiss).not.toHaveBeenCalled();
    expect(c.guardando()).toBeNull();
  });
});
