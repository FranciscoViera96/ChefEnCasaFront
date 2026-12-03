import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthStore } from '../store/auth.store';
import { SESION_PRUEBA } from '../testing';
import { jwtInterceptor } from './jwt.interceptor';

describe('jwtInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let store: AuthStore;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([jwtInterceptor])), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    store = TestBed.inject(AuthStore);
  });

  afterEach(() => httpMock.verify());

  it('agrega el token a las peticiones de la API', () => {
    store.setUsuario(SESION_PRUEBA);
    http.get(`${environment.apiUrl}/Receta`).subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/Receta`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer tok-123');
    req.flush({});
  });

  it('no envía el token a otros dominios', () => {
    store.setUsuario(SESION_PRUEBA);
    http.get('https://otro-dominio.com/datos').subscribe();
    const req = httpMock.expectOne('https://otro-dominio.com/datos');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('no agrega el header sin sesión', () => {
    http.get(`${environment.apiUrl}/Receta`).subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/Receta`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });
});
