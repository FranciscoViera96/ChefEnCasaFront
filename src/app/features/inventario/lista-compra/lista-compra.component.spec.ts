import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular/standalone';
import { of, throwError } from 'rxjs';

import { ItemListaCompra } from '../../../core/models';
import { ListaCompraService } from '../../../core/services/lista-compra/lista-compra.service';
import { NotificacionService } from '../../../core/services/ui/notificacion.service';
import { SESION_PRUEBA } from '../../../core/testing';
import { ListaCompraComponent, agruparPorCategoria } from './lista-compra.component';

const item = (detalleId: number, nombre: string, categoria: string, comprado = false): ItemListaCompra => ({
  detalleId,
  ingredienteId: detalleId,
  nombre,
  imagenUrl: '',
  categoria,
  cantidad: 100,
  unidadMedidaSugerida: 'gramos',
  comprado
});

describe('agruparPorCategoria', () => {
  it('agrupa por categoría con lo pendiente primero', () => {
    const grupos = agruparPorCategoria([
      item(1, 'tomate', 'Verduras', true),
      item(2, 'leche', 'Lácteos'),
      item(3, 'cebolla', 'Verduras'),
      item(4, 'sal', '')
    ]);
    expect(grupos.map((g) => g.categoria)).toEqual(['Lácteos', 'Otros', 'Verduras']);
    expect(grupos[2].items.map((i) => i.nombre)).toEqual(['cebolla', 'tomate']);
  });
});

describe('ListaCompraComponent', () => {
  let servicio: Record<'obtener' | 'marcarComprado' | 'quitar' | 'pasarADespensa', ReturnType<typeof vi.fn>>;
  let notificacion: { conAccion: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.setItem('chef_sesion', JSON.stringify(SESION_PRUEBA));
    servicio = {
      obtener: vi.fn().mockReturnValue(
        of({ listaCompraId: 1, fechaCreacion: null, items: [item(1, 'tomate', 'Verduras'), item(2, 'leche', 'Lácteos', true)] })
      ),
      marcarComprado: vi.fn().mockReturnValue(of(undefined)),
      quitar: vi.fn().mockReturnValue(of(undefined)),
      pasarADespensa: vi.fn().mockReturnValue(of({ movidos: 1, message: 'ok' }))
    };
    notificacion = { conAccion: vi.fn(), error: vi.fn() };
    TestBed.configureTestingModule({
      imports: [ListaCompraComponent],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: ListaCompraService, useValue: servicio },
        { provide: NotificacionService, useValue: notificacion }
      ]
    });
  });

  afterEach(() => localStorage.clear());

  const crear = () => {
    const fixture = TestBed.createComponent(ListaCompraComponent);
    fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();
    return fixture;
  };

  it('carga y agrupa la lista', () => {
    const fixture = crear();
    expect(servicio.obtener).toHaveBeenCalledWith('u-1');
    expect(fixture.componentInstance.comprados()).toBe(1);
    expect(fixture.nativeElement.querySelectorAll('[data-test="item-lista"]').length).toBe(2);
  });

  it('marca como comprado y revierte si falla', () => {
    const c = crear().componentInstance;
    const tomate = c.items()[0];

    c.alternarComprado(tomate);
    expect(servicio.marcarComprado).toHaveBeenCalledWith('u-1', 1, true);
    expect(c.comprados()).toBe(2);

    servicio.marcarComprado.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    c.alternarComprado(c.items()[0]);
    expect(c.items()[0].comprado).toBe(true);
    expect(notificacion.error).toHaveBeenCalled();
  });

  it('quita un ítem', () => {
    const c = crear().componentInstance;
    c.quitar(c.items()[0]);
    expect(servicio.quitar).toHaveBeenCalledWith('u-1', 1);
    expect(c.items().map((i) => i.nombre)).toEqual(['leche']);
  });

  it('pasa lo comprado a la despensa', () => {
    const c = crear().componentInstance;
    c.pasarADespensa();
    expect(servicio.pasarADespensa).toHaveBeenCalledWith('u-1');
    expect(c.items().map((i) => i.nombre)).toEqual(['tomate']);
    expect(notificacion.conAccion).toHaveBeenCalledWith('1 ingrediente pasó a tu despensa.', 'Ver despensa', expect.any(Function));
  });

  it('muestra el estado vacío', () => {
    servicio.obtener.mockReturnValue(of({ listaCompraId: null, fechaCreacion: null, items: [] }));
    expect(crear().nativeElement.querySelector('[data-test="lista-vacia"]')).not.toBeNull();
  });
});
