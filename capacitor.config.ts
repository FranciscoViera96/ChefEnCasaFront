import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Configuración de la app nativa (Android/iOS).
 *
 * CHEF_MOVIL_DEV=1 (lo pone `npm run movil:dev`) permite hablar con la API local por
 * http (http://10.0.2.2:5080 desde el emulador de Android). Nunca se usa en una
 * build de producción: ahí la API debe ir por https.
 */
const desarrollo = process.env['CHEF_MOVIL_DEV'] === '1';

const config: CapacitorConfig = {
  appId: 'cl.chefencasa.app',
  appName: 'Chef en Casa',
  webDir: 'www',
  server: {
    // Android sirve la app en https://localhost (iOS en capacitor://localhost); la API los admite por CORS.
    androidScheme: 'https',
    cleartext: desarrollo
  },
  android: {
    // La app se sirve por https; en desarrollo la API local va por http.
    allowMixedContent: desarrollo
  },
  plugins: {
    LocalNotifications: {
      iconColor: '#16a34a'
    }
  }
};

export default config;
