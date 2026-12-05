/**
 * App nativa en desarrollo (`npm run movil:dev`).
 * 10.0.2.2 es "localhost del PC" visto desde el emulador de Android. Con un teléfono
 * físico usa la IP del PC en tu red (p. ej. http://192.168.1.20:5080/api) y levanta la
 * API escuchando en esa interfaz (ver docs/ENTORNO_LOCAL.md).
 */
export const environment = {
  production: false,
  apiUrl: 'http://10.0.2.2:5080/api'
};
