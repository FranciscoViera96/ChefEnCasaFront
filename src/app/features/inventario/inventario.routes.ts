import { Routes } from '@angular/router';

export const INVENTARIO_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./inventario-list/inventario-list.component').then((m) => m.InventarioListComponent)
  }
];
