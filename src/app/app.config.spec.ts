import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { appConfig } from './app.config';
import { AuthStore } from './core/store/auth.store';

describe('appConfig', () => {
  afterEach(() => localStorage.clear());

  it('los inicializadores corren sin errores y la sesión queda cargada antes de arrancar', async () => {
    localStorage.setItem('chef_sesion', JSON.stringify({ token: 't', usuarioId: 'u-1', nombre: 'Ana', email: 'a@b.cl', puntos: 0 }));
    TestBed.configureTestingModule({ providers: appConfig.providers });

    await TestBed.inject(ApplicationInitStatus).donePromise; // rechaza si un inicializador falla
    expect(TestBed.inject(AuthStore).estaLogueado()).toBe(true);
  });
});
