import { TestBed } from '@angular/core/testing';
import { UsuarioSesion } from '../models';
import { AlmacenamientoSesion } from '../services/plataforma/almacenamiento-sesion';
import { AuthStore } from './auth.store';

const SESION: UsuarioSesion = { token: 'tok', usuarioId: 'u-1', nombre: 'Ana', email: 'ana@test.cl', puntos: 5 };

describe('AuthStore', () => {
  beforeEach(() => localStorage.clear());

  const crear = () => TestBed.inject(AuthStore);

  it('empieza sin sesión si no hay nada guardado', () => {
    const store = crear();
    expect(store.estaLogueado()).toBe(false);
    expect(store.token()).toBeNull();
  });

  it('restaura la sesión guardada', () => {
    localStorage.setItem('chef_sesion', JSON.stringify(SESION));
    const store = crear();
    expect(store.estaLogueado()).toBe(true);
    expect(store.token()).toBe('tok');
  });

  it('descarta una sesión guardada corrupta', () => {
    localStorage.setItem('chef_sesion', '{no es json');
    expect(crear().estaLogueado()).toBe(false);
    expect(localStorage.getItem('chef_sesion')).toBeNull();
  });

  it('guarda y limpia la sesión', () => {
    const store = crear();
    store.setUsuario(SESION);
    expect(store.usuario()).toEqual(SESION);
    expect(JSON.parse(localStorage.getItem('chef_sesion')!)).toEqual(SESION);

    store.limpiarSesion();
    expect(store.estaLogueado()).toBe(false);
    expect(localStorage.getItem('chef_sesion')).toBeNull();
  });

  it('actualizarDatos cambia nombre y puntos sin perder el token', () => {
    const store = crear();
    store.setUsuario(SESION);
    store.actualizarDatos({ nombre: 'Ana María', puntos: 50 });

    expect(store.usuario()).toEqual({ ...SESION, nombre: 'Ana María', puntos: 50 });
    expect(JSON.parse(localStorage.getItem('chef_sesion')!).nombre).toBe('Ana María');
  });

  it('actualizarDatos no hace nada sin sesión', () => {
    const store = crear();
    store.actualizarDatos({ nombre: 'X' });
    expect(store.usuario()).toBeNull();
  });
});

describe('AuthStore en la app nativa', () => {
  let guardado: Record<string, string>;
  let almacenamiento: Partial<AlmacenamientoSesion>;

  beforeEach(() => {
    localStorage.clear();
    guardado = {};
    almacenamiento = {
      esNativo: true,
      leerSincrono: () => null,
      leer: vi.fn(async (k: string) => guardado[k] ?? null),
      guardar: vi.fn(async (k: string, v: string) => void (guardado[k] = v)),
      eliminar: vi.fn(async (k: string) => void delete guardado[k])
    };
    TestBed.configureTestingModule({ providers: [{ provide: AlmacenamientoSesion, useValue: almacenamiento }] });
  });

  it('no lee localStorage: la sesión llega del almacenamiento seguro al inicializar', async () => {
    guardado['chef_sesion'] = JSON.stringify(SESION);
    const store = TestBed.inject(AuthStore);
    expect(store.estaLogueado()).toBe(false);

    await store.inicializar();
    expect(store.token()).toBe('tok');
  });

  it('migra una sesión antigua de localStorage al almacenamiento seguro y la borra de localStorage', async () => {
    localStorage.setItem('chef_sesion', JSON.stringify(SESION));
    const store = TestBed.inject(AuthStore);

    await store.inicializar();
    expect(store.usuario()).toEqual(SESION);
    expect(JSON.parse(guardado['chef_sesion'])).toEqual(SESION);
    expect(localStorage.getItem('chef_sesion')).toBeNull();
  });

  it('descarta una sesión segura corrupta', async () => {
    guardado['chef_sesion'] = '{mal';
    const store = TestBed.inject(AuthStore);
    await store.inicializar();
    expect(store.estaLogueado()).toBe(false);
    expect(guardado['chef_sesion']).toBeUndefined();
  });

  it('guarda y limpia en el almacenamiento seguro, no en localStorage', () => {
    const store = TestBed.inject(AuthStore);
    store.setUsuario(SESION);
    expect(almacenamiento.guardar).toHaveBeenCalledWith('chef_sesion', JSON.stringify(SESION));
    expect(localStorage.getItem('chef_sesion')).toBeNull();

    store.limpiarSesion();
    expect(almacenamiento.eliminar).toHaveBeenCalledWith('chef_sesion');
    expect(store.estaLogueado()).toBe(false);
  });
});
