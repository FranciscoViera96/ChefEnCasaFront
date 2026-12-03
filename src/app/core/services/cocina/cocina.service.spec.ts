import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { CocinaService } from './cocina.service';

describe('CocinaService', () => {
  const base = `${environment.apiUrl}/Cocina`;
  let service: CocinaService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CocinaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('prepara la receta con POST', () => {
    service.preparar({ usuarioId: 'u-1', recetaId: 7 }).subscribe();
    const req = httpMock.expectOne(`${base}/preparar`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ usuarioId: 'u-1', recetaId: 7 });
    req.flush({ mensaje: 'ok', puntosObtenidos: 10, resumenInventario: [] });
  });

  it('evalúa faltantes con el usuario como query param', () => {
    service.evaluarFaltantes(7, 'u-1').subscribe();
    const req = httpMock.expectOne((r) => r.url === `${base}/evaluar-faltantes/7`);
    expect(req.request.params.get('usuarioId')).toBe('u-1');
    req.flush({ puedeCocinar: true, faltantes: [] });
  });
});
