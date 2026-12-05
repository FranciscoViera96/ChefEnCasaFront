# Chef en Casa – Front: análisis inicial

Fecha: 2026-12-03 · Rama revisada: `claude/affectionate-goodall-lhx731` (commit `8633d38`)

> **Actualización (etapas 1 a 3 completadas):** ver las secciones [9](#9-estado-tras-las-etapas-1-y-2) y [10](#10-etapa-3-autenticación-completa-y-perfil) al final. Las secciones 1 a 8 describen el código tal como estaba antes de los cambios.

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

## 9. Estado tras las etapas 1 y 2

| Aspecto | Antes | Ahora |
|---|---|---|
| `ng build` | ❌ Falla (prerender SSR) | ✅ Compila, sin SSR (estático en `www/`) |
| `ng test` | ❌ No compila | ✅ 62 tests en 18 archivos |
| Arquitectura | NgModules, `any`, estado mutable | Standalone, DTOs tipados, signals, rutas por feature |
| `npm audit --omit=dev` | 11 vulnerabilidades | 0 |
| CI | No había | GitHub Actions: tests + build |
| Sesión | Se borraba al abrir la app | Persiste; si hay sesión, `/auth` redirige a la app; un 401 cierra la sesión |
| Perfil / Comunidad | Pestañas en blanco | Perfil mínimo con cerrar sesión; Comunidad muestra "Próximamente" |

### Discrepancias con la API corregidas (verificadas contra `chefencasa-back`)
- **Despensa:** la API devuelve `almacenId` y `cantidadEnGramosOMl`. El front leía `cantidad` y `unidadDeMedida`, que no existen, así que las cantidades no se mostraban. Ahora también se usa `almacenId` para identificar cada ítem (lote) de la lista.
- `IngredienteService.obtenerPorId` llamaba a `/Ingrediente/{id}`, que no existe. La ruta correcta es `/Ingredientes/{id}`.
- La respuesta paginada trae `totalRegistros` (no `total`). El listado de recetas trae `calorias` y `cantidadLikes`, pero no `esSinGluten`.
- El login es solo por correo (`LoginRequestDTO.Email`): la etiqueta "Usuario o correo" era engañosa.

### Hallazgos en el backend (para el equipo de la API)
1. ✅ *Resuelto en la etapa 8 (sección 15).* **No hay autenticación JWT configurada.** `Program.cs` llama a `UseAuthentication()`, pero no hay `AddAuthentication().AddJwtBearer(...)`. Consecuencias:
   - Ningún endpoint valida el token: todos son públicos.
   - `POST /usuario/logout` tiene `[Authorize]` sin esquema configurado, así que probablemente responde 500 y el token nunca se revoca. El front limpia la sesión igual.
2. ✅ *Resuelto en la etapa 8 (sección 15).* **El cliente dice quién es** (`usuarioId` en la URL o el cuerpo) en Almacén, Cocina, Historial, Perfil y Comentarios. Con el punto 1, cualquiera puede leer o modificar los datos de otro usuario. Recomendación: activar JWT, poner `[Authorize]` en los controllers y obtener el usuario de `User.FindFirst(ClaimTypes.NameIdentifier)`.
3. Los errores vienen con distintas claves (`message`, `mensaje`, `error`) y a veces incluyen `detalle` con el mensaje interno de la excepción. Conviene unificar en un solo formato (`ProblemDetails`) y no exponer detalles internos en producción.
4. `CORS AllowAll` y `AdminController` (`robar-recetas`, `reajustar-medidas`) quedan abiertos sin autenticación.

### Endpoints disponibles que el front aún no usa
~~`POST /Cocina/preparar`~~ · ~~`GET /Cocina/evaluar-faltantes/{recetaId}`~~ (en uso desde la etapa 4) · `POST /ListaCompra/agregar-faltantes` · `GET /Historial/usuario/{id}` · `GET /Receta/top` · `POST /Receta/buscar-avanzado` · `POST /Comunidad/valorar` · `POST /Comunidad/reportar` · `POST /Comentario` y `GET /Comentario/receta/{id}` · `GET/POST /PerfilSalud/...` (perfil de salud, consumo diario y resumen de calorías) · `GET /usuario/perfil/{id}` y `PUT /usuario/editar` (el servicio ya existe en el front).

### Pendiente para las siguientes etapas
- ~~**Etapa 3:** registro, verificación, recuperación de contraseña y perfil completo~~ → hecho, ver sección 10.
- ~~**Etapa 4:**~~ → hecho, ver sección 11. Bugs del buscador de ingredientes y del listado de recetas, fechas de caducidad (UTC frente a hora local), "Completar receta" con `/Cocina/preparar`, y un tema visual unificado (hoy la barra de pestañas se ve oscura en dispositivos en modo oscuro).
- **Etapa 5:** Capacitor (Android/iOS) y guardar la sesión en almacenamiento seguro.
- **Bundle:** el build standalone de Ionic deja todos los componentes usados en el bundle inicial (1,06 MB, unos 207 kB transferidos). Para una app que carga desde el dispositivo es aceptable. Si se vuelve un problema, se pueden usar componentes standalone con la carga diferida de `IonicModule`.

## 10. Etapa 3: autenticación completa y perfil

### Qué se agregó
| Pantalla | Ruta | Endpoints |
|---|---|---|
| Registro | `/auth/registro` | `POST /usuario/create` |
| Verificación de cuenta | `/auth/verificacion?email=` | `POST /usuario/verificar`, `POST /usuario/reenviar-codigo` |
| Recuperar contraseña (2 pasos) | `/auth/recuperar` | `POST /usuario/forgot-password`, `POST /usuario/reset-password` |
| Perfil (nivel, rango, estadísticas) | `/tabs/perfil` | `GET /usuario/perfil/{id}` |
| Editar perfil (modal) | — | `PUT /usuario/editar` |

Flujos:
- **Registro → verificación → login:** el correo viaja precargado en cada paso.
- **Login con cuenta sin verificar (403):** lleva a la verificación con un aviso.
- **Reenvío de código:** queda bloqueado 60 s después de cada envío.
- **Perfil:** se refresca cada vez que se abre la pestaña o se desliza hacia abajo, y sincroniza el nombre y los puntos de la sesión.

Reglas del front:
- Contraseña de al menos 8 caracteres, con letras y números (`core/utils/validadores.ts`).
- Código de 6 dígitos.
- Correo validado sin los espacios que agrega el autocompletado.
- Límites de largo iguales a los de la base de datos.

### Hallazgos en el backend (complementan la sección 9)
1. **La API no valida la contraseña** (ni largo ni complejidad). El front exige 8 caracteres con letras y números, pero la regla debe estar también en la API.
2. **`PUT /usuario/editar` sobrescribe el teléfono** y `GET /usuario/perfil` no lo devuelve. Si el usuario solo cambia su nombre, el teléfono queda en `null`. El front lo advierte en el formulario. Solución en la API: devolver `TelefonoPrefijo/TelefonoNumero` en `PerfilUsuarioDTO`, o no tocar el teléfono cuando viene `null`.
3. **Los códigos se generan con `new Random()`**, que no es criptográficamente seguro, y **no hay límite de intentos**. Un código de 6 dígitos que vive 15 minutos se puede adivinar por fuerza bruta. Recomendación: `RandomNumberGenerator.GetInt32(100000, 1000000)`, un límite de intentos por código y rate limiting en `verificar`, `reset-password` y `login`.
4. **Enumeración de cuentas:** `reenviar-codigo` y `verificar` responden "Usuario no encontrado", lo que revela si un correo está registrado. `forgot-password` sí lo hace bien (responde siempre lo mismo).
5. **El `ResetToken` se guarda en texto plano** en la tabla de usuarios. Convendría guardar su hash.

## 11. Etapa 4: buscadores, fechas, cocinar y tema

### Qué se corrigió
**Buscador de ingredientes (modal "Agregar a despensa")**
- Antes había dos flujos de búsqueda que competían: texto y categoría se pisaban, y una respuesta lenta podía reemplazar a una más nueva.
- Ahora hay un solo flujo con `switchMap`: la respuesta vieja se descarta.
- El texto espera 400 ms; el cambio de categoría busca al instante.
- Texto y categoría se combinan.
- No se consulta la API con menos de 2 letras (la API lo exige), y se explica por qué.
- Un error de red ya no deja el buscador muerto: se muestra el error y la siguiente búsqueda funciona.

**Listado de recetas**
- Una búsqueda nueva cancela la anterior.
- Si falla una página, `paginaActual` no avanza y el siguiente scroll la reintenta (antes se saltaba la página).
- Hay estados de error con "Reintentar" y de lista vacía ("Sin resultados" / "Aún no hay recetas").

**Fechas de caducidad (UTC frente a hora local)**
- Antes, la fecha se enviaba con `toISOString()`. En Chile (UTC-3), un ingrediente guardado de noche quedaba con el día siguiente, y `"2026-12-07T00:00:00"` se mostraba como el 6.
- Ahora las fechas viajan como `YYYY-MM-DD` local (`core/utils/fechas.ts`), y los días restantes se cuentan por calendario.
- La despensa muestra "Vence hoy", "Vence mañana", "Venció ayer", "Vence en N días" y la fecha corta.
- Los tests pasan en UTC, en `America/Santiago` y en UTC+14.

**Completar receta**
- Al abrir una receta se consulta `GET /Cocina/evaluar-faltantes/{id}`. Se muestra si tienes todo y se marca ✓ o ✗ en cada ingrediente. Si la consulta falla, la receta se ve igual.
- "Completar receta" llama a `POST /Cocina/preparar`.
- Si faltan ingredientes, la confirmación lo advierte.
- Al terminar, se muestran los puntos ganados y el consumo de la despensa, se suman los puntos a la sesión y se vuelve a evaluar la despensa.
- Si la API responde 400 (p. ej. "Stock insuficiente de 'leche'…"), se muestra ese mensaje y la receta no queda como completada.
- Se quitó el botón de favoritos: la API no tiene endpoint para eso y el botón solo cambiaba de color.

**Unidades**
- `core/utils/unidades.ts` traduce los plurales del catálogo antes de enviarlos: "Unidades" pasa a "unidad", "Manojos" a "manojo", "Porciones" a "porción" y "Pizcas" a "pizca" (ver hallazgo 1).
- Al agregar frutas y verduras se sugiere "Unidades"; para el resto, "Gramos".

**Tema visual**
- Solo tema claro: se quitó `dark.system.css`. En teléfonos en modo oscuro, la barra de pestañas y las listas se veían negras sobre pantallas blancas.
- `color-scheme: light` en `index.html`.
- Las pantallas de autenticación comparten el fondo `.fondo-auth`. El override global `--ion-background-color: #121212` ya no oscurece el resto de la app.
- Las recetas sin foto usan un placeholder local (`public/img/receta-placeholder.svg`) en vez de una URL externa.

### Hallazgos en el backend (complementan las secciones 9 y 10)
1. **`ConversionesMedidas` no reconoce los plurales de su propio catálogo:** "Unidades", "Manojos", "Porciones" y "Pizcas" (los devuelve `/Catalogos/unidades-medida`). La conversión cae al caso por defecto y guarda la cantidad como gramos: "3 Unidades" de huevo quedan como 3 g en vez de 150 g. El front ya envía el singular, pero la API debería normalizar (minúsculas, sin plural) o el catálogo debería usar los nombres que el conversor entiende.
2. **Los lotes solo se fusionan si `FechaCaducidad` es exactamente igual.** Si llega una fecha con hora (como hacía el front antes), cada ingreso crea un lote aparte. Conviene comparar solo `.Date`.
3. **`/Cocina/preparar` consume lotes vencidos** (FEFO sin filtrar `EstaVencido`). Se puede "cocinar" con ingredientes vencidos y `evaluar-faltantes` los cuenta como disponibles. Decidir si es intencional; si no, excluirlos o avisar.
4. **Favoritos sin endpoint:** la entidad `RecetaFavorita` y su tabla existen en la API, pero ningún controlador las expone. *(Corregido: antes este punto decía que no había tabla.)*
5. **`ListaCompra` no tiene `GET`:** se puede agregar faltantes (`POST /ListaCompra/agregar-faltantes`), pero no hay forma de leer la lista. Esto bloquea la pantalla de lista de compras.

### Pendiente
Ver [`HOJA_DE_RUTA.md`](HOJA_DE_RUTA.md).

## 12. Etapa 5: perfil de salud y filtros

### Qué se agregó
| Pantalla | Ruta | Endpoints |
|---|---|---|
| Mi salud | `/tabs/perfil/salud` | `GET /PerfilSalud/{id}`, `POST /PerfilSalud/actualizar`, `GET /Ingredientes/buscar` (alergias) |
| Tarjeta "Mi salud" en el perfil | `/tabs/perfil` | `GET /PerfilSalud/{id}` |
| Listado de recetas filtrado | `/tabs/recetas` | `GET /Receta?usuarioId=` |

- **Cálculo** (`core/utils/nutricion.ts`, igual que `CalculadoraNutricional.cs` en la API):
  - IMC y su clasificación OMS.
  - TMB con Mifflin-St Jeor.
  - Calorías de mantención (el máximo diario) con el factor de actividad.
  - Meta diaria: −500 kcal para bajar de peso, sin bajar de 1200 (mujeres) o 1500 (hombres); +300 kcal para ganar masa.
  - Macros: proteína por kg, grasas al 25 % y carbohidratos el resto.
  - El front solo muestra una vista previa; los valores guardados los calcula la API. Los tests de ambos lados usan los mismos casos.
- **Dieta:** vegana (implica vegetariana), vegetariana, sin gluten y sin lácteos.
- **Alergias:** se buscan en el catálogo. La API agrega por su cuenta las variantes ("leche" → "leche descremada") y solo devuelve las que eligió el usuario.
- **Listado de recetas:** muestra "Según tu perfil: Vegana · 2 alergias" con un enlace para cambiarlo. Si el usuario cambia su dieta o alergias, la lista se recarga al volver a la pestaña.

### Cambios en la API ([chefencasa-back#1](https://github.com/FranciscoViera96/chefencasa-back/pull/1))
- `PerfilSalud` agrega sexo, fecha de nacimiento, nivel de actividad y calorías de mantención (con migración).
- El backend calcula IMC, TMB, calorías y macros. El cliente ya no envía esos valores y los datos fuera de rango responden 400.
- La expansión de alergias compara palabras completas, sin tildes ni plurales: "leche" ya no oculta recetas con lechuga.
- Se corrigieron las unidades en plural (hallazgo 1 de la sección 11).
- Proyecto de tests xUnit y CI con `dotnet build` y `dotnet test`.

### Pendiente o a decidir
- `GET /PerfilSalud/{id}` responde **404** cuando el usuario no tiene perfil. Funciona (el front lo trata como "sin perfil"), pero el navegador lo registra como error. Se podría responder `200` con `null`.
- El perfil tiene condiciones médicas (diabetes, hipertensión, colesterol) que la API guarda pero no usa: las recetas no tienen datos de azúcar ni sodio para filtrar. Por eso no se muestran.

## 13. Etapa 6: Recomendados, lista de compras y despensa

### Qué se agregó
| Pantalla | Ruta | Endpoints |
|---|---|---|
| Para ti (Recomendados) | `/tabs/recomendados` | `GET /Receta/recomendadas?usuarioId=&limite=`, `POST /ListaCompra/agregar-faltantes` |
| Lista de compras | `/tabs/inventario/lista-compra` | `GET /ListaCompra/{id}`, `PUT` y `DELETE /ListaCompra/{id}/items/{detalleId}`, `POST /ListaCompra/{id}/pasar-a-despensa` |
| Despensa por urgencia, editar y eliminar | `/tabs/inventario` | `PUT` y `DELETE /Almacen/{id}/{almacenId}` |
| Detalle de receta: "Agregar a mi lista de compras" | `/tabs/recetas/:id` | `POST /ListaCompra/agregar-faltantes` |

- **Recomendados** (pestaña "Para ti"):
  - Grupos *Puedes cocinarlas ya* y *Te falta poco*.
  - Cada tarjeta muestra la cobertura (%), cuántos ingredientes tienes, los que vencen pronto y lo que falta con su cantidad.
  - Se puede agregar a la lista lo que falta de una receta, o de todas a la vez (un ingrediente repetido se suma una sola vez).
  - Se recalcula cada vez que se entra a la pestaña.
  - Si no hay resultados, muestra el umbral que definió el administrador e invita a ir a la despensa.
- **Lista de compras:**
  - Agrupada por categoría, con lo pendiente primero.
  - Marcar y quitar ítems son cambios optimistas: si la API falla, se revierten.
  - "Pasar N comprados a la despensa" los agrega con la vida útil del catálogo y los saca de la lista.
- **Despensa:**
  - Secciones *Vencidos*, *Por vencer* (≤ 3 días) y *El resto*, ordenadas por caducidad.
  - Al tocar un ingrediente se puede editar la cantidad (g/ml) y la fecha, o eliminarlo.
  - Las cantidades se muestran como "250 g" o "1,2 kg".
  - Se recarga al volver a la pestaña: cocinar o pasar compras la modifican.

### Algoritmo (en la API, `MotorRecomendaciones`)
- Cobertura = promedio, sobre los ingredientes de la receta, de `min(stock / requerido, 1)`. Si un ingrediente aparece dos veces se suma; los "a gusto" (cantidad 0) cuentan como cubiertos si hay algo de stock.
- Los lotes vencidos no cuentan.
- Orden: primero las que se pueden cocinar, luego las que usan más ingredientes por vencer, luego la cobertura y por último los me gusta.
- Respeta los filtros de salud del perfil (dieta y alergias).
- Configuración en la tabla `CONFIGURACIONES`: `Recomendados.UmbralCobertura` (50 %) y `Recomendados.DiasPorVencer` (3). Se cambian con `GET /Admin/configuracion` y `PUT /Admin/configuracion/{clave}`.

### Cambios en la API (rama `claude/affectionate-goodall-lhx731` de chefencasa-back)
- Endpoints de recomendaciones, configuración, lista de compras y edición de lotes (ver la tabla).
- Cocinar y evaluar faltantes ya no usan lotes vencidos (hallazgo 3 de la sección 11).
- La caducidad se guarda solo con la fecha, sin hora, para que los lotes del mismo día se unan (hallazgo 2).
- `GET /ListaCompra/{usuarioId}` resuelve el hallazgo 5.
- Migración `ConfiguracionRecomendados` y tests (motor, mapeos, servicios con EF InMemory).

### Pendiente o a decidir
- La pantalla de administración para cambiar el umbral no existe en el front: por ahora se cambia con Swagger.
- ✅ *Resuelto en la etapa 8:* `/Admin` exige el rol Admin (sección 15).
- Siguiente en la hoja de ruta: medir el desperdicio ("se botó") y ordenar Recomendados por reputación o comentarios.

## 14. Etapa 7: seguimiento nutricional

### Qué se agregó
| Pantalla | Ruta | Endpoints |
|---|---|---|
| Mi diario | `/tabs/perfil/diario` | `GET /PerfilSalud/{id}/resumen-diario?fecha=`, `GET /PerfilSalud/{id}/consumos?fecha=`, `POST /PerfilSalud/{id}/consumo`, `DELETE /PerfilSalud/{id}/consumos/{consumoId}` |
| Mi progreso | `/tabs/perfil/progreso` | `GET /PerfilSalud/{id}/historial-calorias?desde=&hasta=&agrupacion=dia\|mes`, `GET` y `POST /PerfilSalud/{id}/peso` |
| Tarjeta "Mi diario" en el perfil | `/tabs/perfil` | `GET /PerfilSalud/{id}/resumen-diario?fecha=` |
| Detalle de receta: anotar 1 porción | `/tabs/recetas/:id` | `POST /PerfilSalud/{id}/consumo` con `recetaId` |

- **Día local:**
  - El front envía la fecha y hora local sin zona (`2026-12-04T22:15:00`) y consulta por `YYYY-MM-DD` local.
  - Así, una once a las 22:00 en Chile cuenta para ese día, aunque en UTC ya sea el siguiente. Antes, el resumen usaba el día UTC.
- **Meta y máximo:**
  - La barra de calorías termina en el máximo (mantención) y una línea marca la meta.
  - Entre la meta y el máximo el estado es ámbar ("sobre tu meta, bajo tu máximo"); sobre el máximo es rojo.
- **Gráficos** (`shared/components/graficos`, SVG propio, sin librerías):
  - Columnas de calorías y línea de peso: una serie por gráfico.
  - Líneas de referencia rotuladas (meta, máximo).
  - Tooltip al tocar.
  - Tabla oculta para lectores de pantalla.
  - Los días sin registros quedan como hueco, no como cero.
- **Año:** promedio diario por mes, contando solo los días con registros.
- **Peso:** registrarlo actualiza el perfil y recalcula las metas (lo hace la API).

### Cambios en la API (rama `claude/affectionate-goodall-lhx731` de chefencasa-back)
- Endpoints de la tabla. `POST /consumo` ahora acepta `fechaLocal` y `porciones`.
- Validación:
  - Tipo de comida (Desayuno, Almuerzo, Once, Cena o Snack).
  - Calorías entre 0 y 10.000 y macros hasta 1000 g.
  - Porciones entre 0,25 y 20.
  - Fechas no futuras ni de más de 400 días.
  - Peso en el mismo rango que el perfil.
- Con `recetaId`, la API calcula las calorías y los macros de la receta; el cliente no las decide.
- Reglas puras en `DiarioNutricional`, con tests (servicio con EF InMemory).
- **No requiere migraciones:** las tablas `CONSUMOS_DIARIOS` e `HISTORIALES_PESO` ya existían.

### Hallazgo corregido durante la prueba en el navegador
- Ionic entrega las `componentProps` de un modal asignándolas directamente sobre la instancia.
- Un `input()` de signal queda reemplazado por el valor y `this.dia()` falla.
- Los modales deben usar `@Input()` común; el spec ahora lo simula igual que Ionic.

### Pendiente o a decidir
- Los consumos guardados antes de esta etapa tienen la hora en UTC: algunos pueden aparecer en el día siguiente.
- ✅ *Resuelto en la etapa 8:* al anotar una receta se eligen las porciones con un selector.

## 15. Etapa 8: app nativa, porciones y JWT real

### Porciones al terminar de cocinar
- Tras confirmar la receta, el resumen (puntos y lo descontado de la despensa) da paso a **"¿Cuántas porciones comiste?"**.
- Opciones con un toque, calculadas por `opcionesPorciones()` (`core/utils/diario.ts`):
  - Receta de 4 → `0`, `1`, `2`, `3`, `Todo (4)`. De 1 → `0`, `Todo (1)`.
  - Recetas grandes muestran hasta 5 números y "Todo" (máximo 20, el tope de la API).
  - Sin porciones conocidas → `0`, `1`, `2`, `3`.
- **0** cierra sin anotar (cocinó pero no comió). Desde el botón "Anotar en mi diario" del detalle no se ofrece el 0.
- Cada botón muestra las calorías aproximadas y tiene una etiqueta para lectores de pantalla.
- Modal `PorcionesConsumidasComponent` (hoja deslizable). Envía `porciones` a `POST /PerfilSalud/{id}/consumo`.

### App nativa (Capacitor 8)
- `capacitor.config.ts`: `appId` `cl.chefencasa.app`, `webDir` `www`, proyecto `android/` en el repo.
- **iOS** no se generó: `npx cap add ios` necesita macOS con Xcode (ver `ENTORNO_LOCAL.md`).
- Capacitor 8 y no 9: la CLI 9 exige Node 24 y el proyecto usa Node 22 LTS.
- Configuración `movil` (`environment.movil.ts`): API en `http://10.0.2.2:5080/api` (el PC visto desde el emulador).
  El http solo se habilita con `npm run movil:dev` (`CHEF_MOVIL_DEV=1` → `cleartext` y `allowMixedContent`); `npm run movil:build` lo deja apagado.
- **Sesión segura** (`AlmacenamientoSesion`): Keystore/Keychain con `capacitor-secure-storage-plugin` en nativo, `localStorage` en web.
  - En nativo la lectura es asíncrona: `AuthStore.inicializar()` corre en `provideAppInitializer`, antes de que los guards decidan.
  - Una sesión antigua en `localStorage` se migra al almacenamiento seguro y se borra.
- **Avisos de vencimiento** (`RecordatoriosService`, `@capacitor/local-notifications`):
  - Reglas puras en `planificarRecordatorios()` (`core/utils/recordatorios.ts`): víspera y mismo día a las 9:00; un aviso por día aunque venzan varios productos; nada en el pasado; horizonte de 30 días y máximo 60 avisos (iOS admite 64 pendientes).
  - Ids estables por día (`AAAAMMDD·10 + 1|2`): reprogramar no duplica avisos.
  - Se reprograman al entrar a las pestañas y al cargar la despensa; se cancelan al cerrar sesión. Tocar un aviso abre la despensa.
  - Se pide permiso la primera vez; si el usuario lo niega, no se insiste.
  - En el navegador el servicio no hace nada.

### JWT real en la API (rama `claude/affectionate-goodall-lhx731` de chefencasa-back)
- `AddJwtBearer` con la misma clave del login (`JwtSettings:Secret`, mínimo 32 caracteres). El token dura 30 días e incluye id, email, rol y `jti`.
- **Todo exige sesión** (política por defecto). Son públicos solo `login`, `create`, `verificar`, `reenviar-codigo`, `forgot-password` y `reset-password`.
- **Logout real:** cada petición comprueba que el token siga registrado en `ACCESOS_USUARIOS`, sin revocar ni vencer. El logout lo borra y el token deja de servir.
- **Propietario** (`PropietarioFilter` + `Seguridad` en Domain):
  - Todo `usuarioId` de la ruta, la query o el cuerpo (también en listas) debe ser el del token. Si no, 403.
  - Los administradores pueden operar sobre cualquier usuario.
- **Rol** `Usuario` o `Admin` (migración `RolUsuario`, columna `USUARIOS.Rol`, por defecto `Usuario`). `/api/Admin/*` exige Admin.
- **CORS** por configuración (`Cors:OrigenesPermitidos`). Por defecto: `http://localhost:4200`, `http://localhost:8100`, `https://localhost`, `http://localhost` y `capacitor://localhost`.
- Swagger con botón **Authorize** (pegar el token sin "Bearer").
- Pruebas: reglas y filtro (unitarias) y la API completa en memoria con `WebApplicationFactory` (401, 403, logout, admin, CORS, Swagger).
- El front ya enviaba `Authorization: Bearer` y, ante un 401, cierra la sesión y vuelve al login.

### Hallazgo corregido durante la prueba en el navegador
- `inject()` dentro de `provideAppInitializer` solo funciona **antes del primer `await`**. Después falla con NG0203 y la app no arranca.
- Se corrigió obteniendo los servicios al inicio. `app.config.spec.ts` ejecuta los inicializadores reales para detectarlo.
- Similar: el objeto de un plugin de Capacitor es un proxy que responde a cualquier propiedad (`ngOnDestroy`, `then`). Por eso se envuelve en un objeto normal antes de entregarlo por inyección de dependencias.

### Pendiente o a decidir
- No se compiló el APK en este entorno (no hay Android SDK). Hay que probarlo en Android Studio.
- Faltan íconos y pantalla de inicio propios (`npx @capacitor/assets generate`).
- Android 12+ puede atrasar unos minutos los avisos si el usuario no permite alarmas exactas. Para avisos de vencimiento es aceptable.
- Rotar `JwtSettings:Secret` y las claves de Spoonacular y DeepL, y moverlas a *user-secrets* o variables de entorno: hoy están en `appsettings.json` dentro del repo.
- Producción: la API debe ir por https con un dominio propio, y su URL va en `environment.prod.ts`.

