# Chef en Casa – Front: análisis inicial

Fecha: 2026-12-03 · Rama revisada: `claude/affectionate-goodall-lhx731` (commit `8633d38`)

## 1. Resumen

| Aspecto | Estado |
|---|---|
| Stack | Angular 21 (NgModules, `standalone: false`) + Ionic 8 + Tailwind 3 + SSR (`@angular/ssr` + Express) |
| `ng serve` (desarrollo) | ✅ Levanta |
| `ng build` (producción y desarrollo) | ❌ **Falla**: prerender de `tabs/recetas/:id` sin `getPrerenderParams` |
| `ng test` | ❌ **No compila**: specs apuntan a archivos inexistentes (`./jwt-interceptor`, `./receta`) |
| App móvil nativa | ❌ No hay Capacitor (ni `capacitor.config`, ni `android/`, ni `ios/`) |
| `npm audit` (prod) | 11 vulnerabilidades (1 crítica, 6 altas), todas con `npm audit fix` disponible |

Módulos funcionales:

| Módulo | Estado |
|---|---|
| Login | Funciona contra la API |
| Registro, verificación, recuperar contraseña | Métodos en el servicio, **sin pantallas ni rutas** |
| Recetas: listado | Paginación + scroll infinito + búsqueda en el servidor |
| Recetas: detalle | Ingredientes, nutrición, pasos con check. "Completar" y "Favorito" son **solo locales (TODO)** |
| Despensa: listado | Lista con badge de caducidad y pull-to-refresh |
| Despensa: agregar | Modal con búsqueda, filtro por categoría, madurez y caducidad; guardado en lote |
| Despensa: editar, consumir, eliminar | **No existe** |
| Comunidad | Vacío (sin rutas: pestaña en blanco) |
| Perfil | Vacío (sin rutas: pestaña en blanco). **No hay botón de cerrar sesión** |
| Calorías / registro de consumo | No existe (solo se muestran macros en el detalle de receta) |

## 2. Mapa de conexiones con la API

Base: `environment.apiUrl` = `https://localhost:7068/api` (**igual en prod y dev**).

| Servicio | Método | Endpoint | ¿Se usa en la UI? |
|---|---|---|---|
| AuthService | `login` | `POST /usuario/login` `{email, password}` | Sí |
| | `logout` | `POST /usuario/logout` | **No** (no hay botón) |
| | `registrar` | `POST /usuario/create` | No |
| | `reenviarCodigo` | `POST /usuario/reenviar-codigo` | No |
| | `solicitarCodigoRecuperacion` | `POST /usuario/forgot-password` | No |
| | `resetearContrasena` | `POST /usuario/reset-password` | No |
| RecetaService | `obtenerRecetas` | `GET /Receta?pagina=&tamañoPagina=&busqueda=` | Sí |
| | `obtenerPorId` | `GET /Receta/{id}` | Sí |
| IngredienteService | `obtenerPorId` | `GET /Ingrediente/{id}` | No |
| | `buscar` | `GET /Ingredientes/buscar?termino=&limite=` | Sí |
| | `obtenerPorCategoria` | `GET /Ingredientes/categoria/{cat}?limite=` | Sí |
| CatalogoService | categorías / unidades | `GET /Catalogos/categorias-ingrediente`, `/Catalogos/unidades-medida` | Sí |
| AlmacenService | `listarPorUsuario` | `GET /Almacen/{usuarioId}` | Sí |
| | `agregarLista` | `POST /Almacen/agregar-lista` | Sí |

Observaciones sobre el contrato:
- Las rutas mezclan mayúsculas y minúsculas y singular y plural (`usuario`, `Receta`, `Ingrediente` frente a `Ingredientes`). Conviene unificar en la API.
- El parámetro `tamañoPagina` lleva `ñ`. Funciona porque se codifica en la URL, pero es frágil. Recomiendo `tamanoPagina` o `pageSize` en el backend.
- **Seguridad (backend)**: `GET /Almacen/{usuarioId}` y `usuarioId` en el cuerpo de `agregar-lista` hacen que el cliente diga quién es. La API debe tomar el usuario del JWT e ignorar el que manda el cliente. Si no, cualquiera con un token puede leer o escribir la despensa de otro.
- `ItemAlmacen` no trae un id propio (`almacenId`). Sin él no se puede editar ni borrar un ítem, y si un ingrediente se repite (dos lotes con distinta fecha), el `track item.ingredienteId` del listado rompe.
- Falta un endpoint para "completar receta" (descontar la despensa y sumar puntos), uno para favoritos y uno para el perfil (`/usuario/me`).

## 3. Problemas críticos (bloquean la versión inicial)

1. **El build falla.** `app.routes.server.ts` prerenderiza `**`, incluida `tabs/recetas/:id`. Además, el prerender de rutas protegidas por un guard que lee `localStorage` no tiene sentido.
   → Para una app móvil (Capacitor) **recomiendo quitar SSR** (`outputMode: "static"`, borrar `server.ts`, `main.server.ts`, `app.module.server.ts`, `app.routes.server.ts` y `express`). Esto también elimina 5 de las 11 vulnerabilidades (express, body-parser, proxy-addr, qs) y la lógica `isPlatformBrowser`.
2. **No hay proyecto nativo.** Falta `@capacitor/core`, `@capacitor/cli`, `@capacitor/android` y `@capacitor/ios`, y `capacitor.config.ts`. `ionic.config.json` dice `"type": "angular-standalone"` aunque el proyecto usa NgModules (debe ser `"angular"`) y `app_id` está vacío.
3. **La URL de la API en producción es `localhost`.** En un teléfono, `localhost` es el propio teléfono. Además, el certificado de desarrollo de .NET (https://localhost:7068) no será confiable en Android/iOS. Hay que definir la URL real de producción y, para desarrollo en dispositivo, usar la IP de la LAN o un túnel.
4. **La sesión se borra siempre al abrir la app.** La ruta `''` redirige a `auth/login`, y `LoginComponent.ngOnInit()` llama `authStore.limpiarSesion()`. La sesión guardada en `localStorage` nunca se aprovecha y el token no se revoca en el backend.
   → Si hay sesión, redirigir a `/tabs` (con un guard inverso en login) y no limpiar la sesión en `ngOnInit`.
5. **Rutas inexistentes.** El login enlaza a `/recuperar`, `/registro` y `/verificacion` (cuando la API responde 403). No hay rutas ni ruta comodín `**`, así que esas navegaciones lanzan `NavigationError`.
6. **No hay manejo de 401 ni de expiración del token.** El interceptor solo agrega el header. Si el token expira o es revocado, todas las pantallas fallan con mensajes genéricos. Falta: en un 401, limpiar la sesión y redirigir a login (o refrescar el token si la API lo soporta).
7. **Tests rotos.** `auth.spec.ts` prueba la clase vacía `Auth` (archivo `auth.ts` sobrante), `receta.spec.ts` y `jwt-interceptor.spec.ts` importan archivos que no existen, `app.spec.ts` busca un `<h1>Hello…`, y los specs de componentes no proveen `HttpClient` ni un router. Ninguno pasa.

## 4. Bugs funcionales

**Despensa – agregar ingrediente** (`agregar-ingrediente.component.ts`)
- **Si una búsqueda falla, el buscador muere.** El error del HTTP dentro de `switchMap` termina el `Subject`. Después de un error, el buscador no vuelve a funcionar hasta reabrir el modal. → Usar `catchError` dentro del `switchMap`.
- **Repetir la misma búsqueda no muestra nada.** Al buscar "tomate", borrar el texto y volver a escribir "tomate", `distinctUntilChanged` bloquea la petición y la lista queda vacía.
- La suscripción a `busqueda$` nunca se cancela (fuga de memoria al cerrar el modal). → `takeUntilDestroyed`.
- **Fechas corridas un día.** `toISOString()` y `new Date('YYYY-MM-DD')` trabajan en UTC. En Chile (UTC‑3/‑4), después de las ~21:00 la fecha sugerida salta un día, y la fecha elegida en el selector se interpreta como medianoche UTC, que en hora local es el día anterior. → Manejar `fechaCaducidad` como fecha local `YYYY-MM-DD` (o `DateOnly` en la API).
- `esPerecedero = esFrutaOVerdura || diasVidaUtilEstimada > 0` casi siempre da `true`, y la unidad por defecto es `unidades[0]`, que es arbitraria.
- La búsqueda por texto y el filtro por categoría compiten: el resultado que llega último pisa al otro. No se combinan.

**Recetas – listado**
- **Respuestas de búsquedas viejas se mezclan con la nueva.** Si se escribe rápido, una respuesta lenta de una búsqueda anterior se concatena a la lista nueva, porque no se cancelan las peticiones previas.
- Si falla la carga de una página del scroll infinito, `paginaActual` ya se incrementó y esa página se salta.

**Recetas – detalle**
- "Completar receta" y "Favorito" no llaman a la API: solo cambian el estado local y muestran un toast de éxito, lo que engaña al usuario.
- La "dificultad" se inventa en el front (`> 60 min = Media`).
- El botón flotante (`fixed bottom-20`) depende de la altura del tab bar. Es mejor un `ion-footer` o `ion-fab`.

**Login**
- `console.log('Ingreso autorizado.', res)` **imprime el token en la consola**.
- El campo dice "Usuario o correo", pero se envía como `email` sin validar el formato.

## 5. Arquitectura y calidad de código

- **Código muerto o duplicado:** `core/services/auth/auth.ts` (clase vacía), bloques comentados enteros en `app-module.ts` y `recetas-list.component.html`, y `ComunidadMuroComponent` y `PerfilDetalleComponent`, que no están declarados ni enrutados. Además, en Angular 21 estos dos son standalone por defecto, porque no tienen `standalone: false`.
- **Estilo inconsistente:** algunos servicios y componentes usan `inject()` y otros el constructor. Algunas variables de estado son `boolean` y otras signals (`AuthStore`). Hay `any` en todo `AuthService`. Sugiero estandarizar: `inject()`, signals para el estado de la UI e interfaces DTO tipadas (`LoginRequest`, `LoginResponse`, `RegistroRequest`…).
- **Íconos:** las pestañas usan `addIcons` con nombres y el resto usa `[icon]` con objetos. Conviene registrarlos una sola vez o usar siempre el mismo patrón. Además, `ionicons` no está en `package.json` (llega como dependencia transitiva de `@ionic/angular`): hay que agregarlo explícitamente.
- **Guard:** `router.navigate` + `return false` → mejor `return router.createUrlTree(['/auth/login'])`.
- **Manejo de errores repetido** (spinner, error y reintento en cada componente). Se puede centralizar en un interceptor de errores y un servicio de toasts/loading.
- **NgModules frente a standalone:** Angular 21 e Ionic 8 apuntan a standalone (`@ionic/angular/standalone`, que además reduce el bundle). No es urgente, pero si se va a migrar, conviene hacerlo antes de que crezca la app.
- **Sesión en `localStorage`:** en una app nativa es mejor `@capacitor/preferences` o almacenamiento seguro (Keychain/Keystore) para el token.

## 6. UI / estilos

- **Tema inconsistente:** `variables.css` activa el modo oscuro del sistema y `styles.scss` fuerza fondo `#121212`, pero las pantallas usan fondos claros fijos (`#f3f4f6`, tab bar `bg-white`). El login es oscuro y el resto es claro. En teléfonos con modo oscuro, los `ion-item` y `ion-list` se ven oscuros sobre tarjetas blancas. → Definir una paleta (verde marca) en `variables.css` y decidir claro/oscuro.
- El CSS de Ionic se carga **dos veces** (en `angular.json` → `styles` y en `@import` dentro de `styles.scss`).
- El preflight de Tailwind (`@tailwind base`) choca con el normalize de Ionic. Evaluar `corePlugins: { preflight: false }`.
- `index.html`: `lang="en"`, título `ChefEnCasaFront`, y al viewport le faltan `viewport-fit=cover` (notch) y `user-scalable=no`.
- Las imágenes de respaldo apuntan a Unsplash. Mejor un asset local, que funciona sin conexión y no depende de terceros.
- El bundle inicial (606 kB) supera el budget de 500 kB. Migrar a componentes standalone de Ionic lo reduce.

## 7. Repositorio y herramientas

- `.github/copilot-instructions.md` trae reglas de Azure que no aplican al proyecto.
- `.gitignore` ignora `.vscode/` al final, pero `.vscode/*.json` están versionados.
- README genérico del CLI: falta documentar la configuración de la API, cómo correr en dispositivo, etc.
- `npm audit`: actualizar Angular a ≥ 21.2.20 (XSS en el compilador, fuga en `HttpTransferCache`). Lo de express desaparece si se quita SSR.
- No hay CI (build + test en cada push).

## 8. Plan propuesto (por orden)

**Fase 0 – Base estable**
1. Quitar SSR y dejar un build estático que compile.
2. Agregar Capacitor (Android primero), configurar `ionic.config.json` y `appId`.
3. Configurar las URLs de la API por entorno y documentar cómo apuntar a la API local desde un dispositivo.
4. `npm audit fix` y agregar `ionicons` a las dependencias.
5. Borrar el código muerto y arreglar o regenerar los specs. Agregar CI básico.

**Fase 1 – Autenticación completa**
6. Persistencia real de la sesión (sin limpiarla en login, redirección si ya está logueado).
7. Pantallas de registro, verificación de cuenta y recuperación/reseteo de contraseña, conectadas a los métodos ya existentes.
8. Interceptor de errores: en un 401, cerrar sesión y volver a login.
9. Perfil mínimo: datos del usuario, puntos y cerrar sesión.

**Fase 2 – Núcleo recetario + despensa**
10. Corregir los bugs de búsqueda (sección 4) y el manejo de fechas.
11. Despensa: editar cantidad, consumir y eliminar (requiere un id de ítem en la API).
12. "Completar receta" real (descontar la despensa) y favoritos (requiere endpoints).
13. Unificar el tema visual.

**Fase 3 – Diferenciadores**
14. "¿Qué puedo cocinar con lo que tengo?" (recetas según la despensa), alertas de caducidad, registro de calorías diarias y comunidad.

### Preguntas para el equipo del backend
- ¿La API ya toma el usuario del JWT en `/Almacen`?
- ¿Existen (o se planean) los endpoints de completar receta, favoritos, perfil (`/usuario/me`), editar/eliminar ítem de almacén y refresh token?
- ¿Cuál será la URL pública de la API para la primera versión?
- ¿`fechaCaducidad` es `DateTime` o `DateOnly`?
