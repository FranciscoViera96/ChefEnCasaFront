import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../../core/services/auth/auth.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { RegistroComponent } from './registro.component';

describe('RegistroComponent', () => {
  let registrar: ReturnType<typeof vi.fn>;

  const VALIDO = {
    nombre: ' Ana ',
    email: 'Ana@Test.cl',
    telefonoPrefijo: '+56',
    telefonoNumero: '',
    password: 'secreto123',
    confirmarPassword: 'secreto123',
    policiesAccepted: true
  };

  beforeEach(() => {
    registrar = vi.fn();
    TestBed.configureTestingModule({
      imports: [RegistroComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: AuthService, useValue: { registrar } },
        { provide: NotificacionService, useValue: { exito: vi.fn() } }
      ]
    });
  });

  const crear = () => {
    const fixture = TestBed.createComponent(RegistroComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  it('exige aceptar los términos y que las contraseñas coincidan', () => {
    const componente = crear();
    componente.form.setValue({ ...VALIDO, policiesAccepted: false });
    expect(componente.form.invalid).toBe(true);

    componente.form.setValue({ ...VALIDO, confirmarPassword: 'otra12345' });
    expect(componente.form.hasError('noCoinciden')).toBe(true);

    componente.form.setValue(VALIDO);
    expect(componente.form.valid).toBe(true);
  });

  it('no llama a la API con el formulario inválido', () => {
    crear().registrar();
    expect(registrar).not.toHaveBeenCalled();
  });

  it('normaliza los datos, omite el teléfono vacío y va a la verificación', () => {
    registrar.mockReturnValue(of({ message: 'Cuenta creada.' }));
    const componente = crear();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    componente.form.setValue(VALIDO);
    componente.registrar();

    expect(registrar).toHaveBeenCalledWith({
      nombre: 'Ana',
      email: 'ana@test.cl',
      password: 'secreto123',
      telefonoPrefijo: null,
      telefonoNumero: null,
      policiesAccepted: true
    });
    expect(navigate).toHaveBeenCalledWith(['/auth/verificacion'], {
      queryParams: { email: 'ana@test.cl' },
      replaceUrl: true
    });
  });

  it('envía el teléfono con su prefijo cuando se ingresa', () => {
    registrar.mockReturnValue(of({ message: 'ok' }));
    const componente = crear();
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    componente.form.setValue({ ...VALIDO, telefonoNumero: '912345678' });
    componente.registrar();

    expect(registrar.mock.calls[0][0]).toMatchObject({ telefonoPrefijo: '+56', telefonoNumero: '912345678' });
  });

  it('muestra el error de la API (p. ej. correo ya registrado)', () => {
    registrar.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 400, error: { message: 'Este correo ya se encuentra registrado.' } }))
    );
    const componente = crear();

    componente.form.setValue(VALIDO);
    componente.registrar();

    expect(componente.mensajeError()).toBe('Este correo ya se encuentra registrado.');
    expect(componente.cargando()).toBe(false);
  });
});
