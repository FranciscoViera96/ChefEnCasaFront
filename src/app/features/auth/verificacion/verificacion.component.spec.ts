import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../../core/services/auth/auth.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { VerificacionComponent } from './verificacion.component';

describe('VerificacionComponent', () => {
  let verificarCuenta: ReturnType<typeof vi.fn>;
  let reenviarCodigo: ReturnType<typeof vi.fn>;

  const crear = (queryParams: Record<string, string> = { email: 'ana@test.cl' }) => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: { snapshot: { queryParamMap: convertToParamMap(queryParams) } }
    });
    const fixture = TestBed.createComponent(VerificacionComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  beforeEach(() => {
    verificarCuenta = vi.fn();
    reenviarCodigo = vi.fn();
    TestBed.configureTestingModule({
      imports: [VerificacionComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: AuthService, useValue: { verificarCuenta, reenviarCodigo } },
        { provide: NotificacionService, useValue: { exito: vi.fn() } }
      ]
    });
  });

  it('precarga el correo y avisa si la cuenta está pendiente', () => {
    const componente = crear({ email: 'ana@test.cl', pendiente: '1' });
    expect(componente.form.controls.email.value).toBe('ana@test.cl');
    expect(componente.mensajeInfo()).toContain('no está verificada');
  });

  it('verifica y vuelve al login con el correo', () => {
    verificarCuenta.mockReturnValue(of({ message: 'Cuenta activada exitosamente.' }));
    const componente = crear();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    componente.form.controls.token.setValue('123456');
    componente.verificar();

    expect(verificarCuenta).toHaveBeenCalledWith({ email: 'ana@test.cl', token: '123456' });
    expect(navigate).toHaveBeenCalledWith(['/auth/login'], { queryParams: { email: 'ana@test.cl' }, replaceUrl: true });
  });

  it('no verifica con un código mal formado', () => {
    const componente = crear();
    componente.form.controls.token.setValue('12ab');
    componente.verificar();
    expect(verificarCuenta).not.toHaveBeenCalled();
  });

  it('muestra el error si el código es incorrecto', () => {
    verificarCuenta.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 400, error: { message: 'El código es incorrecto.' } }))
    );
    const componente = crear();

    componente.form.controls.token.setValue('000000');
    componente.verificar();

    expect(componente.mensajeError()).toBe('El código es incorrecto.');
  });

  it('reenvía el código y bloquea el botón durante la espera', () => {
    reenviarCodigo.mockReturnValue(of({ message: 'Código reenviado con éxito.' }));
    const componente = crear();

    componente.reenviarCodigo();
    expect(reenviarCodigo).toHaveBeenCalledWith('ana@test.cl');
    expect(componente.mensajeInfo()).toBe('Código reenviado con éxito.');
    expect(componente.cuentaRegresiva.segundos()).toBeGreaterThan(0);

    componente.reenviarCodigo();
    expect(reenviarCodigo).toHaveBeenCalledTimes(1);
  });

  it('pide el correo antes de reenviar', () => {
    const componente = crear({});
    componente.reenviarCodigo();
    expect(reenviarCodigo).not.toHaveBeenCalled();
    expect(componente.mensajeError()).toContain('Ingresa tu correo');
  });
});
