import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms'; // <-- Elimina el error de formGroup
import { IonicModule } from '@ionic/angular'; // <-- Elimina los errores de ion-card, ion-input, etc.
import { RouterModule } from '@angular/router';

import { LoginComponent } from './login/login.component';

@NgModule({
  declarations: [
    LoginComponent // Declaramos que el login pertenece a este módulo
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonicModule,
    // Configuramos la ruta hija aquí mismo para que sea rápido
    RouterModule.forChild([
      { path: 'login', component: LoginComponent }
    ])
  ]
})
export class AuthModule { }
