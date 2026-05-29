import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';

import { InventarioRoutingModule } from './inventario-routing.module';
import { InventarioListComponent } from './inventario-list/inventario-list.component';
import { AgregarIngredienteComponent } from './agregar-ingrediente/agregar-ingrediente.component';

@NgModule({
  declarations: [
    InventarioListComponent,
    AgregarIngredienteComponent
  ],
  imports: [
    CommonModule,
    IonicModule,
    InventarioRoutingModule
  ]
})
export class InventarioModule { }
