import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ModalController, provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { DiarioService } from '../../../../core/services/diario/diario.service';
import { NotificacionService } from '../../../../core/services/ui/notificacion.service';
import { SESION_PRUEBA } from '../../../../core/testing';
import { RegistrarComidaComponent } from './registrar-comida.component';

describe('RegistrarComidaComponent', () => {
  let registrarConsumo: ReturnType<typeof vi.fn>;
  let dismiss: ReturnType<typeof vi.fn>;
  let notificacion: { error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.setItem('chef_sesion', JSON.stringify(SESION_PRUEBA));
    registrarConsumo = vi.fn().mockReturnValue(of({ message: 'ok', consumoId: 1, calorias: 105 }));
    dismiss = vi.fn().mockResolvedValue(true);
    notificacion = { error: vi.fn() };
    TestBed.configureTestingModule({
      imports: [RegistrarComidaComponent],
      providers: [
        provideIonicAngular(),
        { provide: DiarioService, useValue: { registrarConsumo } },
        { provide: ModalController, useValue: { dismiss } },
        { provide: NotificacionService, useValue: notificacion }
      ]
    });
  });

  afterEach(() => localStorage.clear());

  const crear = (dia = '2026-12-03') => {
    const fixture = TestBed.createComponent(RegistrarComidaComponent);
    // Igual que Ionic con componentProps: asignación directa sobre la instancia.
    Object.assign(fixture.componentInstance, { dia });
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  it('no envía si falta la descripción o las calorías', () => {
    const c = crear();
    c.guardar();
    expect(registrarConsumo).not.toHaveBeenCalled();
    c.form.patchValue({ descripcion: 'plátano', calorias: 20000 });
    c.guardar();
    expect(registrarConsumo).not.toHaveBeenCalled();
  });

  it('registra la comida en el día elegido y cierra el modal', () => {
    const c = crear();
    c.form.patchValue({ tipoComida: 'Once', descripcion: '  Plátano ', calorias: 105, proteinas: 1.3 });
    c.guardar();
    expect(registrarConsumo).toHaveBeenCalledWith('u-1', {
      tipoComida: 'Once',
      descripcionManual: 'Plátano',
      calorias: 105,
      proteinas: 1.3,
      carbohidratos: 0,
      grasas: 0,
      fechaLocal: '2026-12-03T17:30:00'
    });
    expect(dismiss).toHaveBeenCalledWith({ registrado: true });
  });

  it('muestra el error y no cierra', () => {
    registrarConsumo.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 400, error: { message: 'Indica qué comiste.' } })));
    const c = crear();
    c.form.patchValue({ descripcion: 'x', calorias: 10 });
    c.guardar();
    expect(notificacion.error).toHaveBeenCalledWith('Indica qué comiste.');
    expect(dismiss).not.toHaveBeenCalled();
    expect(c.guardando()).toBe(false);
  });
});
