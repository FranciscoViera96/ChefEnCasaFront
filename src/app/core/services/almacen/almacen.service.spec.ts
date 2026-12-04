import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { AgregarAlmacenRequest } from '../../models';
import { AlmacenService } from './almacen.service';

describe('AlmacenService', () => {
  const base = `${environment.apiUrl}/Almacen`;
  const item: AgregarAlmacenRequest = {
    usuarioId: 'u-1',
    ingredienteId: 5,
    cantidad: 2,
    unidadDeMedida: 'Kilos',
    esPerecedero: true,
    fechaCaducidad: '2026-12-10T00:00:00.000Z'
  };
  let service: AlmacenService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AlmacenService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('lista la despensa del usuario', () => {
    service.listarPorUsuario('u-1').subscribe();
    httpMock.expectOne(`${base}/u-1`).flush([]);
  });

  it('agrega un ítem y una lista', () => {
    service.agregar(item).subscribe();
    service.agregarLista([item]).subscribe();

    const uno = httpMock.expectOne(`${base}/agregar`);
    expect(uno.request.body).toEqual(item);
    uno.flush({ message: 'ok' });

    const lista = httpMock.expectOne(`${base}/agregar-lista`);
    expect(lista.request.body).toEqual([item]);
    lista.flush({ message: 'ok' });
  });

  it('edita y elimina un lote', () => {
    const datos = { cantidadEnGramosOMl: 300, esPerecedero: true, fechaCaducidad: '2026-12-20' };
    service.editar('u-1', 'a-9', datos).subscribe();
    const editar = httpMock.expectOne(`${base}/u-1/a-9`);
    expect(editar.request.method).toBe('PUT');
    expect(editar.request.body).toEqual(datos);
    editar.flush(null);

    service.eliminar('u-1', 'a-9').subscribe();
    expect(httpMock.expectOne(`${base}/u-1/a-9`).request.method).toBe('DELETE');
  });
});
