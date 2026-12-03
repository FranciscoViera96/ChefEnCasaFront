import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../../core/services/auth/auth.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { RecuperarComponent } from './recuperar.component';

describe('RecuperarComponent', () => {
  let solicitarCodigoRecuperacion: ReturnType<typeof vi.fn>;
  let resetearContrasena: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    solicitarCodigoRecuperacion = vi.fn().mockReturnValue(of({ message: 'Si el correo está registrado, recibirás un código.' }));
    resetearContrasena = vi.fn();
    TestBed.configureTestingModule({
      imports: [RecuperarComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: AuthService, useValue: { solicitarCodigoRecuperacion, resetearContrasena } },
        { provide: NotificacionService, useValue: { exito: vi.fn() } }
      ]
    });
  });

  const crear = () => {
    const fixture = TestBed.createComponent(RecuperarComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  const pedirCodigo = () => {
    const componente = crear();
    componente.emailForm.setValue({ email: ' ana@test.cl ' });
    componente.solicitarCodigo();
    return componente;
  };

  it('pide el código y pasa al segundo paso', () => {
    const componente = pedirCodigo();
    expect(solicitarCodigoRecuperacion).toHaveBeenCalledWith('ana@test.cl');
    expect(componente.paso()).toBe('codigo');
    expect(componente.mensajeInfo()).toContain('recibirás un código');
  });

  it('cambia la contraseña y vuelve al login', () => {
    resetearContrasena.mockReturnValue(of({ message: 'Contraseña actualizada correctamente.' }));
    const componente = pedirCodigo();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    componente.resetForm.setValue({ token: '654321', newPassword: 'nueva1234', confirmarPassword: 'nueva1234' });
    componente.restablecer();

    expect(resetearContrasena).toHaveBeenCalledWith({ email: 'ana@test.cl', token: '654321', newPassword: 'nueva1234' });
    expect(navigate).toHaveBeenCalledWith(['/auth/login'], { queryParams: { email: 'ana@test.cl' }, replaceUrl: true });
  });

  it('exige una contraseña segura que coincida', () => {
    const componente = pedirCodigo();

    componente.resetForm.setValue({ token: '654321', newPassword: 'corta', confirmarPassword: 'corta' });
    componente.restablecer();
    componente.resetForm.setValue({ token: '654321', newPassword: 'nueva1234', confirmarPassword: 'nueva9999' });
    componente.restablecer();

    expect(resetearContrasena).not.toHaveBeenCalled();
  });

  it('muestra el error si el código expiró', () => {
    resetearContrasena.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 400, error: { message: 'Código inválido o expirado.' } }))
    );
    const componente = pedirCodigo();

    componente.resetForm.setValue({ token: '654321', newPassword: 'nueva1234', confirmarPassword: 'nueva1234' });
    componente.restablecer();

    expect(componente.mensajeError()).toBe('Código inválido o expirado.');
  });

  it('permite volver a cambiar el correo', () => {
    const componente = pedirCodigo();
    componente.cambiarCorreo();
    expect(componente.paso()).toBe('email');
    expect(componente.mensajeInfo()).toBeNull();
  });
});
