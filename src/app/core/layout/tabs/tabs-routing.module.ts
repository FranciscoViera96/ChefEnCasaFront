import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TabsComponent } from './tabs.component';

const routes: Routes = [
  {
    path: '',
    component: TabsComponent,
    children: [
      {
        path: 'recetas',
        loadChildren: () => import('../../../features/recetas/recetas.module').then(m => m.RecetasModule)
      },
      {
        path: 'inventario',
        loadChildren: () => import('../../../features/inventario/inventario.module').then(m => m.InventarioModule)
      },
      {
        path: 'comunidad',
        loadChildren: () => import('../../../features/comunidad/comunidad.module').then(m => m.ComunidadModule)
      },
      {
        path: 'perfil',
        loadChildren: () => import('../../../features/perfil/perfil.module').then(m => m.PerfilModule)
      },
      {
        path: '',
        redirectTo: 'recetas',
        pathMatch: 'full'
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class TabsRoutingModule { }
