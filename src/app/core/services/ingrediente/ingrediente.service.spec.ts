import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { IngredienteService } from './ingrediente.service';

describe('IngredienteService', () => {
  const base = `${environment.apiUrl}/Ingredientes`;
  let service: IngredienteService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(IngredienteService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('obtiene por id en /Ingredientes/{id}', () => {
    service.obtenerPorId(5).subscribe();
    httpMock.expectOne(`${base}/5`).flush({});
  });

  it('busca por término y límite', () => {
    service.buscar('tom', 15).subscribe();
    const req = httpMock.expectOne((r) => r.url === `${base}/buscar`);
    expect(req.request.params.get('termino')).toBe('tom');
    expect(req.request.params.get('limite')).toBe('15');
    req.flush([]);
  });

  it('codifica la categoría en la URL', () => {
    service.obtenerPorCategoria('Frutas y Verduras').subscribe();
    const req = httpMock.expectOne((r) => r.url === `${base}/categoria/Frutas%20y%20Verduras`);
    expect(req.request.params.get('limite')).toBe('50');
    req.flush([]);
  });
});
