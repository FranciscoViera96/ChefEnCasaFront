import { TestBed } from '@angular/core/testing';
import { UsuarioSesion } from '../models';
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
