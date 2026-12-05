// Ejecuta la CLI de Capacitor indicando si es una build de desarrollo, igual en
// Windows, macOS y Linux:  node scripts/capacitor.mjs [--dev] <comando de cap...>
import { spawnSync } from 'node:child_process';

const argumentos = process.argv.slice(2);
const desarrollo = argumentos.includes('--dev');
const comando = argumentos.filter((a) => a !== '--dev');

const resultado = spawnSync('npx', ['cap', ...comando], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, CHEF_MOVIL_DEV: desarrollo ? '1' : '0' }
});

process.exit(resultado.status ?? 1);
