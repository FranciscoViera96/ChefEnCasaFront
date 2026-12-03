import { defineConfig } from 'vitest/config';

// Configuración adicional para `ng test` (la lee el builder @angular/build:unit-test).
export default defineConfig({
  test: {
    server: {
      deps: {
        // Ionic publica módulos ES con imports de directorio que Node no resuelve;
        // Vitest debe procesarlos en lugar de cargarlos tal cual.
        inline: [/@ionic\//, /ionicons/, /@stencil\//]
      }
    }
  }
});
