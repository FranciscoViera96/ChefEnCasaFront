import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthStore } from '../store/auth.store';
import { SESION_PRUEBA } from '../testing';
import { errorInterceptor } from './error.interceptor';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let store: AuthStore;
  let navigate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    navigate = vi.fn().mockResolvedValue(true);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: { navigate } }
      ]
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    store = TestBed.inject(AuthStore);
    store.setUsuario(SESION_PRUEBA);
  });

  afterEach(() => httpMock.verify());

  const responder = (url: string, status: number) => {
    let error: unknown;
    http.get(url).subscribe({ error: (e: unknown) => (error = e) });
    httpMock.expectOne(url).flush({}, { status, statusText: 'x' });
    return error;
  };

  it('con 401 cierra la sesión, vuelve al login y propaga el error', () => {
    const error = responder(`${environment.apiUrl}/Almacen/u-1`, 401);
    expect(store.estaLogueado()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/auth/login'], { replaceUrl: true });
    expect(error).toBeTruthy();
  });

  it('no cierra la sesión en otros errores', () => {
    responder(`${environment.apiUrl}/Almacen/u-1`, 500);
    expect(store.estaLogueado()).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('ignora el 401 del propio login', () => {
    responder(`${environment.apiUrl}/usuario/login`, 401);
    expect(store.estaLogueado()).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });
});
