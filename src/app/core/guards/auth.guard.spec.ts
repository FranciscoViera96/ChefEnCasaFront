import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthStore } from '../store/auth.store';
import { SESION_PRUEBA } from '../testing';
import { authGuard, invitadoGuard } from './auth.guard';

describe('guards de sesión', () => {
  const ejecutar = (guard: typeof authGuard) =>
    TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));

  const url = (resultado: unknown) => TestBed.inject(Router).serializeUrl(resultado as UrlTree);

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('authGuard redirige al login sin sesión', () => {
    expect(url(ejecutar(authGuard))).toBe('/auth/login');
  });

  it('authGuard deja pasar con sesión', () => {
    TestBed.inject(AuthStore).setUsuario(SESION_PRUEBA);
    expect(ejecutar(authGuard)).toBe(true);
  });

  it('invitadoGuard deja pasar sin sesión', () => {
    expect(ejecutar(invitadoGuard)).toBe(true);
  });

  it('invitadoGuard manda a /tabs con sesión', () => {
    TestBed.inject(AuthStore).setUsuario(SESION_PRUEBA);
    expect(url(ejecutar(invitadoGuard))).toBe('/tabs');
  });
});
