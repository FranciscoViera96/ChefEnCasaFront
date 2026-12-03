import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthStore } from '../store/auth.store';

/** Endpoints que pueden responder 401 sin significar "sesión expirada". */
const RUTAS_PUBLICAS = ['/usuario/login', '/usuario/logout'];

/**
 * Si la API responde 401 (token inválido o expirado), cierra la sesión local
 * y vuelve al login. El error se propaga igual para que el componente reaccione.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authStore = inject(AuthStore);
  const router = inject(Router);

  return next(req).pipe(
    catchError((err: unknown) => {
      const esDeNuestraApi = req.url.startsWith(environment.apiUrl);
      const esRutaPublica = RUTAS_PUBLICAS.some((ruta) => req.url.toLowerCase().includes(ruta));

      if (err instanceof HttpErrorResponse && err.status === 401 && esDeNuestraApi && !esRutaPublica) {
        authStore.limpiarSesion();
        router.navigate(['/auth/login'], { replaceUrl: true });
      }

      return throwError(() => err);
    })
  );
};
