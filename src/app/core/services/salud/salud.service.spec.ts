import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { SaludService } from './salud.service';

describe('SaludService', () => {
  const base = `${environment.apiUrl}/PerfilSalud`;
  let service: SaludService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(SaludService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('obtiene el perfil del usuario', () => {
    let resultado: unknown;
    service.obtenerPerfil('u-1').subscribe((p) => (resultado = p));
    httpMock.expectOne(`${base}/u-1`).flush({ peso: 70 });
    expect(resultado).toEqual({ peso: 70 });
  });

  it('un 404 significa que aún no hay perfil', () => {
    let resultado: unknown = 'sin respuesta';
    service.obtenerPerfil('u-1').subscribe((p) => (resultado = p));
    httpMock.expectOne(`${base}/u-1`).flush({ message: 'no' }, { status: 404, statusText: 'Not Found' });
    expect(resultado).toBeNull();
  });

  it('otros errores se propagan', () => {
    let error: unknown;
    service.obtenerPerfil('u-1').subscribe({ error: (e) => (error = e) });
    httpMock.expectOne(`${base}/u-1`).flush({}, { status: 500, statusText: 'Error' });
    expect(error).toBeTruthy();
  });

  it('actualiza con POST', () => {
    service.actualizar({ usuarioId: 'u-1' } as never).subscribe();
    const req = httpMock.expectOne(`${base}/actualizar`);
    expect(req.request.method).toBe('POST');
    req.flush({ message: 'ok' });
  });
});
