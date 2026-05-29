import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '../store/auth.store';

export const authGuard: CanActivateFn = () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  // El AuthStore ya maneja internamente el isPlatformBrowser
  if (authStore.estaLogueado()) {
    return true;
  }

  router.navigate(['/auth/login']);
  return false;
};
