import { Routes } from '@angular/router';

export const PERFIL_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./perfil-detalle/perfil-detalle.component').then((m) => m.PerfilDetalleComponent)
  },
  {
    path: 'salud',
    loadComponent: () => import('./perfil-salud/perfil-salud.component').then((m) => m.PerfilSaludComponent)
  }
];
