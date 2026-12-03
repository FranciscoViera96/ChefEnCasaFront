import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { AuthStore } from '../../store/auth.store';
import { SESION_PRUEBA } from '../../testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const base = `${environment.apiUrl}/usuario`;
  let service: AuthService;
  let store: AuthStore;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AuthService);
    store = TestBed.inject(AuthStore);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('login envía las credenciales y guarda la sesión', () => {
    service.login({ email: 'ana@test.cl', password: 'x' }).subscribe();

    const req = httpMock.expectOne(`${base}/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'ana@test.cl', password: 'x' });
    req.flush(SESION_PRUEBA);

    expect(store.usuario()).toEqual(SESION_PRUEBA);
  });

  it('login fallido no guarda sesión', () => {
    service.login({ email: 'ana@test.cl', password: 'mala' }).subscribe({ error: () => undefined });
    httpMock.expectOne(`${base}/login`).flush({ message: 'Credenciales incorrectas.' }, { status: 400, statusText: 'Bad Request' });
    expect(store.estaLogueado()).toBe(false);
  });

  it('logout limpia la sesión aunque el backend falle', () => {
    store.setUsuario(SESION_PRUEBA);
    let completo = false;
    service.logout().subscribe({ complete: () => (completo = true) });

    httpMock.expectOne(`${base}/logout`).flush({}, { status: 500, statusText: 'Error' });

    expect(completo).toBe(true);
    expect(store.estaLogueado()).toBe(false);
  });

  it('usa los endpoints de la cuenta', () => {
    service.registrar({ nombre: 'Ana', email: 'a@a.cl', password: 'x', policiesAccepted: true }).subscribe();
    service.verificarCuenta({ email: 'a@a.cl', token: '123' }).subscribe();
    service.reenviarCodigo('a@a.cl').subscribe();
    service.solicitarCodigoRecuperacion('a@a.cl').subscribe();
    service.resetearContrasena({ email: 'a@a.cl', token: '123', newPassword: 'nueva' }).subscribe();

    for (const ruta of ['create', 'verificar', 'reenviar-codigo', 'forgot-password', 'reset-password']) {
      const req = httpMock.expectOne(`${base}/${ruta}`);
      expect(req.request.method).toBe('POST');
      req.flush({ message: 'ok' });
    }
  });
});
