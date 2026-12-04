import { Routes } from '@angular/router';
import { TabsComponent } from './tabs.component';

export const TABS_ROUTES: Routes = [
  {
    path: '',
    component: TabsComponent,
    children: [
      {
        path: 'recetas',
        loadChildren: () => import('../../../features/recetas/recetas.routes').then((m) => m.RECETAS_ROUTES)
      },
      {
        path: 'recomendados',
        loadComponent: () =>
          import('../../../features/recomendados/recomendados.component').then((m) => m.RecomendadosComponent)
      },
      {
        path: 'inventario',
        loadChildren: () => import('../../../features/inventario/inventario.routes').then((m) => m.INVENTARIO_ROUTES)
      },
      {
        path: 'comunidad',
        loadComponent: () =>
          import('../../../features/comunidad/comunidad-muro/comunidad-muro.component').then((m) => m.ComunidadMuroComponent)
      },
      {
        path: 'perfil',
        loadChildren: () => import('../../../features/perfil/perfil.routes').then((m) => m.PERFIL_ROUTES)
      },
      { path: '', redirectTo: 'recetas', pathMatch: 'full' }
    ]
  }
];
