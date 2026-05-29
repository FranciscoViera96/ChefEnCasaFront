//import { NgModule, provideBrowserGlobalErrorListeners } from '@angular/core';
//import { BrowserModule } from '@angular/platform-browser';

//// --- 1. IMPORTACIONES DE RUTAS E IONIC ---
//import { RouteReuseStrategy } from '@angular/router';
//import { IonicModule, IonicRouteStrategy } from '@ionic/angular';

//// --- 2. IMPORTACIONES DE HTTP E INTERCEPTORES ---
//import { provideHttpClient, withInterceptors, withFetch } from '@angular/common/http';
//import { jwtInterceptor } from './core/interceptors/jwt/jwt.interceptor';

//import { AppRoutingModule } from './app-routing.module';
//import { App } from './app';

//@NgModule({
//  declarations: [
//    App
//  ],
//  imports: [
//    BrowserModule,
//    AppRoutingModule,
//    // --- 3. FUNDAMENTAL: Inicializa Ionic para que funcionen los componentes nativos ---
//    IonicModule.forRoot()
//  ],
//  providers: [
//    provideBrowserGlobalErrorListeners(),

//    // --- 4. ESTRATEGIA DE RUTAS DE IONIC (El escudo contra el colapso de pantalla) ---
//    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },

//    // --- 5. CONFIGURACIÓN OPTIMIZADA PARA SSR: withFetch + Interceptor seguro ---
//    provideHttpClient(
//      withFetch(),
//      withInterceptors([jwtInterceptor])
//    )
//  ],
//  bootstrap: [App]
//})
//export class AppModule { }
import { NgModule, provideBrowserGlobalErrorListeners } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser'; // <-- CERO HIDRATACIÓN AQUÍ

import { RouteReuseStrategy } from '@angular/router';
import { IonicModule, IonicRouteStrategy } from '@ionic/angular';
import { provideHttpClient, withInterceptors, withFetch } from '@angular/common/http';
import { jwtInterceptor } from './core/interceptors/jwt/jwt.interceptor';

import { AppRoutingModule } from './app-routing.module';
import { App } from './app';

@NgModule({
  declarations: [
    App
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    IonicModule.forRoot()
  ],
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideHttpClient(withFetch(), withInterceptors([jwtInterceptor]))
    // <-- ELIMINAMOS EL PROVIDE CLIENT HYDRATION DE AQUÍ
  ],
  bootstrap: [App]
})
export class AppModule { }
