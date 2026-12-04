# Chef en Casa – Front

App móvil de Chef en Casa: recetario, despensa virtual y seguimiento nutricional.
Se conecta a la API [`chefencasa-back`](https://github.com/FranciscoViera96/chefencasa-back).

**Stack:** Angular 21 (componentes standalone, zoneless, signals) · Ionic 8 · Tailwind 3 · Vitest.

## Requisitos

- Node 22
- npm 11 (el `package.json` lo declara en `packageManager`). Con npm 10, `npm install` puede fallar con
  `Cannot read properties of null (reading 'edgesOut')`; usa `npx npm@11 install`. `npm ci` funciona con ambos.

## Comandos

```bash
npm ci                         # instalar dependencias
npm start                      # servidor de desarrollo en http://localhost:4200
npm test -- --watch=false      # tests unitarios (Vitest)
npm run build                  # build de producción en www/
```

## API

La URL base está en `src/environments/environment.ts` (desarrollo) y `environment.prod.ts` (producción).
Por defecto apunta a `https://localhost:7068/api` (perfil `https` de la API).

> En un teléfono o emulador `localhost` es el propio dispositivo: usa la IP de tu PC en la red local
> (o `10.0.2.2` en el emulador de Android) y el perfil `http` de la API.

## Estructura

```
src/app/
├── app.config.ts / app.routes.ts   # bootstrap y rutas raíz
├── core/                           # todo lo transversal, sin UI de features
│   ├── models/                     # DTOs tipados contra la API (un archivo por dominio)
│   ├── services/<dominio>/         # solo HTTP: un servicio por controller de la API
│   ├── services/ui/                # servicios de interfaz (toasts)
│   ├── store/                      # estado global con signals (sesión)
│   ├── interceptors/               # JWT y manejo de 401
│   ├── guards/                     # authGuard / invitadoGuard
│   ├── utils/                      # funciones puras de negocio (caducidad, fechas, unidades, nutrición, errores)
│   └── layout/tabs/                # navegación por pestañas
├── shared/components/              # componentes de UI reutilizables entre features
└── features/<feature>/             # pantallas; cada una con su <feature>.routes.ts
    ├── auth/        login, registro, verificación, recuperar contraseña
    ├── recetas/     listado, detalle, completar receta (descuenta la despensa)
    ├── inventario/  despensa, agregar ingredientes
    ├── comunidad/   (próximamente)
    └── perfil/      perfil (nivel, rango), mi salud (calorías, dieta, alergias), edición de datos, cierre de sesión
```

### Convenciones

- Componentes **standalone**, que importan los componentes de Ionic desde `@ionic/angular/standalone`.
- Inyección con `inject()`.
- Estado de la pantalla con **signals**. La app es *zoneless*: un valor que no es signal no se vuelve a dibujar al cambiar.
- Los servicios solo hacen HTTP. Las reglas de negocio van en `core/utils` como funciones puras con su spec.
- Los mensajes de error de la API se obtienen con `mensajeDeError()`.
- Las fechas sin hora (caducidad) viajan como `YYYY-MM-DD` local: usa `core/utils/fechas.ts`, nunca `toISOString()`.
- Las validaciones de formulario compartidas están en `core/utils/validadores.ts` (correo, contraseña, código, límites de la BD).
- Cada servicio, utilidad y componente tiene su `*.spec.ts` al lado.

## Documentación

- [`docs/ANALISIS_INICIAL.md`](docs/ANALISIS_INICIAL.md): análisis inicial y estado de cada etapa.
- [`docs/ENTORNO_LOCAL.md`](docs/ENTORNO_LOCAL.md): cómo levantar BD, API y app en Windows.
- [`docs/HOJA_DE_RUTA.md`](docs/HOJA_DE_RUTA.md): lo que falta, por etapas (Recomendados, despensa, nutrición, app nativa).
