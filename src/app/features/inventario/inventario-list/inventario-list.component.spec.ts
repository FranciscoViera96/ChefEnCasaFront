import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { ItemAlmacen } from '../../../core/models';
import { AlmacenService } from '../../../core/services/almacen/almacen.service';
import { AuthStore } from '../../../core/store/auth.store';
import { SESION_PRUEBA } from '../../../core/testing';
import { InventarioListComponent } from './inventario-list.component';

const ITEM: ItemAlmacen = {
  almacenId: 'a-1',
  ingredienteId: 1,
  nombreIngrediente: 'huevo',
  imagenUrl: '',
  categoria: 'Lácteos y Huevos',
  cantidadEnGramosOMl: 180,
  esPerecedero: true,
  fechaCaducidad: null,
  estaVencido: false
};

describe('InventarioListComponent', () => {
  let listarPorUsuario: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    listarPorUsuario = vi.fn();
    TestBed.configureTestingModule({
      imports: [InventarioListComponent],
      providers: [provideIonicAngular(), { provide: AlmacenService, useValue: { listarPorUsuario } }]
    });
  });

  const crear = () => {
    const fixture = TestBed.createComponent(InventarioListComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  it('sin sesión muestra error y no llama a la API', () => {
    const componente = crear();
    expect(componente.mensajeError()).toBe('Sesión inválida.');
    expect(listarPorUsuario).not.toHaveBeenCalled();
  });

  it('carga la despensa del usuario de la sesión', () => {
    TestBed.inject(AuthStore).setUsuario(SESION_PRUEBA);
    listarPorUsuario.mockReturnValue(of([ITEM]));

    const componente = crear();

    expect(listarPorUsuario).toHaveBeenCalledWith('u-1');
    expect(componente.items()).toEqual([ITEM]);
  });

  it('muestra el mensaje de la API si falla', () => {
    TestBed.inject(AuthStore).setUsuario(SESION_PRUEBA);
    listarPorUsuario.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500, error: { message: 'Error al obtener la despensa.' } })));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(crear().mensajeError()).toBe('Error al obtener la despensa.');
  });

  it('colorea la caducidad según la urgencia', () => {
    TestBed.inject(AuthStore).setUsuario(SESION_PRUEBA);
    listarPorUsuario.mockReturnValue(of([]));
    const componente = crear();
    const enDias = (d: number) => new Date(Date.now() + d * 864e5).toISOString();

    expect(componente.colorCaducidad(null)).toBe('medium');
    expect(componente.colorCaducidad(enDias(-2))).toBe('danger');
    expect(componente.colorCaducidad(enDias(2))).toBe('warning');
    expect(componente.colorCaducidad(enDias(10))).toBe('success');
  });
});
