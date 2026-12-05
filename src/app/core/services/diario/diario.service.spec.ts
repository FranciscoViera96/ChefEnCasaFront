import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { DiarioService } from './diario.service';

describe('DiarioService', () => {
  const base = `${environment.apiUrl}/PerfilSalud/u-1`;
  let service: DiarioService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(DiarioService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('registra, lista y elimina comidas', () => {
    const datos = { tipoComida: 'Cena' as const, recetaId: 7, porciones: 1, fechaLocal: '2026-12-05T21:00:00' };
    service.registrarConsumo('u-1', datos).subscribe();
    const post = http.expectOne(`${base}/consumo`);
    expect(post.request.body).toEqual(datos);
    post.flush({ message: 'ok', consumoId: 1, calorias: 300 });

    service.listarConsumos('u-1', '2026-12-05').subscribe();
    expect(http.expectOne(`${base}/consumos?fecha=2026-12-05`).request.method).toBe('GET');

    service.eliminarConsumo('u-1', 3).subscribe();
    expect(http.expectOne(`${base}/consumos/3`).request.method).toBe('DELETE');
  });

  it('pide el resumen y el historial con las fechas locales', () => {
    service.resumenDiario('u-1', '2026-12-05').subscribe();
    http.expectOne(`${base}/resumen-diario?fecha=2026-12-05`).flush({});

    service.historialCalorias('u-1', '2026-11-29', '2026-12-05', 'dia').subscribe();
    http.expectOne(`${base}/historial-calorias?desde=2026-11-29&hasta=2026-12-05&agrupacion=dia`).flush({});
  });

  it('registra y lista el peso', () => {
    service.registrarPeso('u-1', 70.5, '2026-12-05T08:00:00').subscribe();
    const post = http.expectOne(`${base}/peso`);
    expect(post.request.body).toEqual({ nuevoPeso: 70.5, fechaLocal: '2026-12-05T08:00:00' });
    post.flush({ message: 'ok' });

    service.historialPeso('u-1', '2026-01-01', '2026-12-05').subscribe();
    http.expectOne(`${base}/peso?desde=2026-01-01&hasta=2026-12-05`).flush([]);
  });
});
