import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { CatalogoService } from './catalogo.service';

describe('CatalogoService', () => {
  const base = `${environment.apiUrl}/Catalogos`;
  let service: CatalogoService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CatalogoService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('pide las unidades una sola vez y las reutiliza', () => {
    const recibidas: string[][] = [];
    service.obtenerUnidadesMedida().subscribe((u) => recibidas.push(u));
    httpMock.expectOne(`${base}/unidades-medida`).flush(['Gramos']);

    service.obtenerUnidadesMedida().subscribe((u) => recibidas.push(u));
    httpMock.expectNone(`${base}/unidades-medida`);

    expect(recibidas).toEqual([['Gramos'], ['Gramos']]);
  });

  it('pide las categorías de ingrediente', () => {
    service.obtenerCategoriasIngrediente().subscribe();
    httpMock.expectOne(`${base}/categorias-ingrediente`).flush([]);
  });
});
