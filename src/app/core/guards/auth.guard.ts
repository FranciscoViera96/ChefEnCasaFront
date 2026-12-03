import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '../store/auth.store';

/** Solo deja pasar a usuarios con sesión; si no, redirige al login. */
export const authGuard: CanActivateFn = () => {
  return inject(AuthStore).estaLogueado() || inject(Router).createUrlTree(['/auth/login']);
};

/** Solo deja pasar a usuarios sin sesión (login, registro…); si no, redirige a la app. */
export const invitadoGuard: CanActivateFn = () => {
  return !inject(AuthStore).estaLogueado() || inject(Router).createUrlTree(['/tabs']);
};
