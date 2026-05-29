import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RecetasListComponent } from './recetas-list/recetas-list.component';
import { RecetaDetalleComponent } from './receta-detalle/receta-detalle.component'; // <-- Importa tu nuevo componente

const routes: Routes = [
  {
    path: '',
    component: RecetasListComponent
  },
  {
    path: ':id', // <-- EL FIX DEL ERROR ROJO: Atrapa cualquier ID (ej. /tabs/recetas/249)
    component: RecetaDetalleComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class RecetasRoutingModule { }
