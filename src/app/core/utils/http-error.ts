import { HttpErrorResponse } from '@angular/common/http';

/**
 * Extrae un mensaje legible de un error HTTP.
 * La API responde con `{ message }`, `{ mensaje }` o `{ error }` según el controller.
 */
export function mensajeDeError(err: unknown, porDefecto = 'Ocurrió un error inesperado.'): string {
  if (!(err instanceof HttpErrorResponse)) return porDefecto;

  if (err.status === 0) {
    return 'No pudimos conectar con el servidor. Revisa tu conexión.';
  }

  const cuerpo: unknown = err.error;
  if (typeof cuerpo === 'string' && cuerpo.trim()) return cuerpo;

  if (cuerpo && typeof cuerpo === 'object') {
    const { message, mensaje, error } = cuerpo as Record<string, unknown>;
    const texto = message ?? mensaje ?? error;
    if (typeof texto === 'string' && texto.trim()) return texto;
  }

  return porDefecto;
}
