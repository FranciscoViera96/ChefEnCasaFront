import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../../core/services/auth/auth.service';
import { SESION_PRUEBA } from '../../../core/testing';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let login: ReturnType<typeof vi.fn>;

  const crear = (queryParams: Record<string, string> = {}) => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: { snapshot: { queryParamMap: convertToParamMap(queryParams) } }
    });
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  beforeEach(() => {
    login = vi.fn();
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideIonicAngular(), provideRouter([]), { provide: AuthService, useValue: { login } }]
    });
  });

  it('exige un correo válido y una contraseña', () => {
    const componente = crear();
    componente.loginForm.setValue({ email: 'no-es-correo', password: 'x' });
    expect(componente.loginForm.invalid).toBe(true);

    componente.loginForm.setValue({ email: 'ana@test.cl', password: 'x' });
    expect(componente.loginForm.valid).toBe(true);
  });

  it('precarga el correo recibido por query param', () => {
    expect(crear({ email: 'ana@test.cl' }).loginForm.controls.email.value).toBe('ana@test.cl');
  });

  it('no llama a la API si el formulario es inválido', () => {
    crear().iniciarSesion();
    expect(login).not.toHaveBeenCalled();
  });

  it('navega a recetas tras un login exitoso', () => {
    login.mockReturnValue(of(SESION_PRUEBA));
    const componente = crear();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    componente.loginForm.setValue({ email: ' ana@test.cl ', password: 'x' });
    componente.iniciarSesion();

    expect(login).toHaveBeenCalledWith({ email: 'ana@test.cl', password: 'x' });
    expect(navigate).toHaveBeenCalledWith(['/tabs/recetas'], { replaceUrl: true });
    expect(componente.cargando()).toBe(false);
  });

  it('con 403 (cuenta sin verificar) lleva a la verificación', () => {
    login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    const componente = crear();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    componente.loginForm.setValue({ email: 'ana@test.cl', password: 'x' });
    componente.iniciarSesion();

    expect(navigate).toHaveBeenCalledWith(['/auth/verificacion'], {
      queryParams: { email: 'ana@test.cl', pendiente: 1 }
    });
  });

  it('muestra el mensaje de la API cuando falla', () => {
    login.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 400, error: { message: 'Credenciales incorrectas.' } }))
    );
    const componente = crear();

    componente.loginForm.setValue({ email: 'ana@test.cl', password: 'mala' });
    componente.iniciarSesion();

    expect(componente.mensajeError()).toBe('Credenciales incorrectas.');
    expect(componente.cargando()).toBe(false);
  });
});
