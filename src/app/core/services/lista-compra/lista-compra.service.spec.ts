import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { ListaCompraService } from './lista-compra.service';

describe('ListaCompraService', () => {
  const base = `${environment.apiUrl}/ListaCompra`;
  let service: ListaCompraService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ListaCompraService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('obtiene la lista del usuario', () => {
    service.obtener('u-1').subscribe();
    http.expectOne(`${base}/u-1`).flush({ listaCompraId: null, fechaCreacion: null, items: [] });
  });

  it('agrega faltantes con el formato de la API', () => {
    service.agregarFaltantes('u-1', [{ ingredienteId: 3, nombre: 'cilantro', cantidadFaltanteGramos: 20 }]).subscribe();
    const req = http.expectOne(`${base}/agregar-faltantes`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      usuarioId: 'u-1',
      items: [{ ingredienteId: 3, cantidadFaltante: 20, unidadMedidaSugerida: 'gramos' }]
    });
    req.flush({ message: 'ok' });
  });

  it('marca, quita y pasa a la despensa', () => {
    service.marcarComprado('u-1', 9, true).subscribe();
    const marcar = http.expectOne(`${base}/u-1/items/9`);
    expect(marcar.request.method).toBe('PUT');
    expect(marcar.request.body).toEqual({ comprado: true });
    marcar.flush(null);

    service.quitar('u-1', 9).subscribe();
    expect(http.expectOne(`${base}/u-1/items/9`).request.method).toBe('DELETE');

    service.pasarADespensa('u-1').subscribe();
    expect(http.expectOne(`${base}/u-1/pasar-a-despensa`).request.method).toBe('POST');
  });
});
