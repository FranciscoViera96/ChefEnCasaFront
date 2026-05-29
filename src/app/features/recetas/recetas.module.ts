import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';

import { RecetasRoutingModule } from './recetas-routing.module';
import { RecetasListComponent } from './recetas-list/recetas-list.component';
import { RecetaDetalleComponent } from './receta-detalle/receta-detalle.component';

@NgModule({
  declarations: [
    RecetasListComponent,
    RecetaDetalleComponent
  ],
  imports: [
    CommonModule,
    IonicModule,
    RecetasRoutingModule
  ]
})
export class RecetasModule { }
