import { Routes } from '@angular/router';

export const AUTH_ROUTES: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./login/login.component').then((m) => m.LoginComponent)
  },
  {
    path: 'registro',
    loadComponent: () => import('./registro/registro.component').then((m) => m.RegistroComponent)
  },
  {
    path: 'verificacion',
    loadComponent: () => import('./verificacion/verificacion.component').then((m) => m.VerificacionComponent)
  },
  {
    path: 'recuperar',
    loadComponent: () => import('./recuperar/recuperar.component').then((m) => m.RecuperarComponent)
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' }
];
