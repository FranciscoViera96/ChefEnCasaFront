import { Routes } from '@angular/router';

export const RECETAS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./recetas-list/recetas-list.component').then((m) => m.RecetasListComponent)
  },
  {
    path: ':id',
    loadComponent: () => import('./receta-detalle/receta-detalle.component').then((m) => m.RecetaDetalleComponent)
  }
];
