import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./login/login.component').then((m) => m.LoginComponent)
  },
  // TODO (etapa 3): registro, verificacion y recuperar.
  { path: '', redirectTo: 'login', pathMatch: 'full' }
];
