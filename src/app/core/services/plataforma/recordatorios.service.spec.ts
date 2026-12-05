import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { SESION_PRUEBA } from '../../testing';
import { AlmacenService } from '../almacen/almacen.service';
import { PLATAFORMA_NATIVA } from './plataforma';
import { NOTIFICACIONES_LOCALES, RecordatoriosService } from './recordatorios.service';

const AHORA = new Date(2026, 11, 5, 8, 0, 0);
const YOGUR = { nombreIngrediente: 'Yogur', esPerecedero: true, cantidadEnGramosOMl: 125, fechaCaducidad: '2026-12-07' };

describe('RecordatoriosService', () => {
  let plugin: Record<string, ReturnType<typeof vi.fn>>;
  let listarPorUsuario: ReturnType<typeof vi.fn>;

  const crear = (nativo: boolean, permiso = 'granted') => {
    plugin = {
      checkPermissions: vi.fn(async () => ({ display: permiso })),
      requestPermissions: vi.fn(async () => ({ display: 'granted' })),
      getPending: vi.fn(async () => ({ notifications: [{ id: 1 }, { id: 2 }] })),
      cancel: vi.fn(async () => undefined),
      schedule: vi.fn(async () => ({ notifications: [] })),
      alTocar: vi.fn(async () => ({ remove: vi.fn() }))
    };
    listarPorUsuario = vi.fn(() => of([YOGUR]));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: PLATAFORMA_NATIVA, useValue: nativo },
        { provide: NOTIFICACIONES_LOCALES, useValue: plugin },
        { provide: AlmacenService, useValue: { listarPorUsuario } }
      ]
    });
    return TestBed.inject(RecordatoriosService);
  };

  afterEach(() => localStorage.clear());

  it('en el navegador no hace nada', async () => {
    const s = crear(false);
    expect(await s.programar([YOGUR], AHORA)).toBe(0);
    await s.cancelarTodos();
    await s.escucharToques();
    expect(Object.values(plugin).every((f) => f.mock.calls.length === 0)).toBe(true);
  });

  it('reemplaza los avisos pendientes por los de la despensa', async () => {
    const s = crear(true);
    expect(await s.programar([YOGUR], AHORA)).toBe(2);

    expect(plugin['cancel']).toHaveBeenCalledWith({ notifications: [{ id: 1 }, { id: 2 }] });
    const programadas = plugin['schedule'].mock.calls[0][0].notifications;
    expect(programadas.map((n: { title: string }) => n.title)).toEqual(['Tu yogur vence mañana', 'Tu yogur vence hoy']);
    expect(programadas[0]).toMatchObject({ id: 202612071, schedule: { at: new Date(2026, 11, 6, 9, 0, 0) }, extra: { ruta: '/tabs/inventario' } });
  });

  it('pide permiso la primera vez y no programa si se niega', async () => {
    const s = crear(true, 'prompt');
    await s.programar([YOGUR], AHORA);
    expect(plugin['requestPermissions']).toHaveBeenCalled();

    const negado = (() => {
      TestBed.resetTestingModule();
      return crear(true, 'denied');
    })();
    expect(await negado.programar([YOGUR], AHORA)).toBe(0);
    expect(plugin['requestPermissions']).not.toHaveBeenCalled();
    expect(plugin['schedule']).not.toHaveBeenCalled();
  });

  it('sincronizar lee la despensa del usuario con sesión y tolera errores', async () => {
    localStorage.setItem('chef_sesion', JSON.stringify(SESION_PRUEBA));
    const s = crear(true);
    // En "nativo" la sesión no se lee de localStorage: se simula la sesión ya cargada.
    s['authStore'].setUsuario(SESION_PRUEBA);
    await s.sincronizar();
    expect(listarPorUsuario).toHaveBeenCalledWith('u-1');

    listarPorUsuario.mockReturnValue(throwError(() => new Error('sin red')));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await expect(s.sincronizar()).resolves.toBeUndefined();
  });

  it('escucha los toques una sola vez', async () => {
    const s = crear(true);
    await s.escucharToques();
    await s.escucharToques();
    expect(plugin['alTocar']).toHaveBeenCalledTimes(1);
  });
});
