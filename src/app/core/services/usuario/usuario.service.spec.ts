import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { UsuarioService } from './usuario.service';

describe('UsuarioService', () => {
  const base = `${environment.apiUrl}/usuario`;
  let service: UsuarioService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(UsuarioService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('obtiene el perfil del usuario', () => {
    service.obtenerPerfil('u-1').subscribe();
    httpMock.expectOne(`${base}/perfil/u-1`).flush({});
  });

  it('edita los datos con PUT', () => {
    const datos = { usuarioId: 'u-1', nombre: 'Ana', telefonoPrefijo: null, telefonoNumero: null };
    service.editarPerfil(datos).subscribe();
    const req = httpMock.expectOne(`${base}/editar`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(datos);
    req.flush({ message: 'ok' });
  });
});
