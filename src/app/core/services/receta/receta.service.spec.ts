import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { RecetaService } from './receta.service';

describe('RecetaService', () => {
  const base = `${environment.apiUrl}/Receta`;
  let service: RecetaService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(RecetaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('pide la página con los parámetros que espera la API', () => {
    service.obtenerRecetas(2, 10, '  pollo ').subscribe();
    const req = httpMock.expectOne((r) => r.url === base);
    expect(req.request.params.get('pagina')).toBe('2');
    expect(req.request.params.get('tamañoPagina')).toBe('10');
    expect(req.request.params.get('busqueda')).toBe('pollo');
    req.flush({ data: [], totalRegistros: 0, paginaActual: 2, totalPaginas: 0 });
  });

  it('omite la búsqueda vacía', () => {
    service.obtenerRecetas(1, 20, '   ').subscribe();
    const req = httpMock.expectOne((r) => r.url === base);
    expect(req.request.params.has('busqueda')).toBe(false);
    expect(req.request.params.has('usuarioId')).toBe(false);
    req.flush({ data: [], totalRegistros: 0, paginaActual: 1, totalPaginas: 0 });
  });

  it('obtiene el detalle por id', () => {
    service.obtenerPorId(7).subscribe();
    httpMock.expectOne(`${base}/7`).flush({});
  });

  it('envía el usuario para que la API aplique sus filtros de salud', () => {
    service.obtenerRecetas(1, 20, '', 'u-1').subscribe();
    const req = httpMock.expectOne((r) => r.url === base);
    expect(req.request.params.get('usuarioId')).toBe('u-1');
    req.flush({ data: [], totalRegistros: 0, paginaActual: 1, totalPaginas: 0 });
  });

  it('pide las recomendadas del usuario', () => {
    service.obtenerRecomendadas('u-1', 10).subscribe();
    const req = httpMock.expectOne((r) => r.url === `${base}/recomendadas`);
    expect(req.request.params.get('usuarioId')).toBe('u-1');
    expect(req.request.params.get('limite')).toBe('10');
    req.flush({ umbralCobertura: 50, diasPorVencer: 3, recetas: [] });
  });
});
