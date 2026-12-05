import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { PreloadAllModules, RouteReuseStrategy, provideRouter, withPreloading } from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular/standalone';

import { routes } from './app.routes';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { jwtInterceptor } from './core/interceptors/jwt.interceptor';
import { RecordatoriosService } from './core/services/plataforma/recordatorios.service';
import { AuthStore } from './core/store/auth.store';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // En la app nativa la sesión vive en el almacenamiento seguro (lectura asíncrona):
    // se carga antes de que los guards decidan si hay sesión.
    provideAppInitializer(() => {
      // inject() solo funciona antes del primer await.
      const authStore = inject(AuthStore);
      const recordatorios = inject(RecordatoriosService);
      return authStore.inicializar().then(() => void recordatorios.escucharToques());
    }),
    provideIonicAngular(),
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideRouter(routes, withPreloading(PreloadAllModules)),
    provideHttpClient(withInterceptors([jwtInterceptor, errorInterceptor]))
  ]
};
