# Levantar el proyecto en Windows (BD + API + front)

Guía para dejar funcionando en un equipo nuevo la base de datos, la API (`chefencasa-back`) y la app (este repo).
Los comandos son para **PowerShell**.

## 1. Instalar herramientas (una sola vez)

```powershell
winget install --id Git.Git -e
winget install --id Microsoft.DotNet.SDK.8 -e
winget install --id OpenJS.NodeJS.LTS -e
```

Cierra y vuelve a abrir PowerShell para que tome los programas nuevos. Luego:

```powershell
dotnet tool install --global dotnet-ef --version 8.0.19   # migraciones de la BD
dotnet dev-certs https --trust                            # certificado HTTPS local de la API (acepta el aviso)
```

Editor opcional: VS Code (`winget install --id Microsoft.VisualStudioCode -e`) o Visual Studio 2022 con la carga de trabajo "ASP.NET y desarrollo web".

## 2. Descargar los repos

```powershell
mkdir C:\dev; cd C:\dev
git clone https://github.com/FranciscoViera96/chefencasa-back.git
git clone https://github.com/FranciscoViera96/ChefEnCasaFront.git
```

## 3. Base de datos

La API se conecta a `Server=localhost;Database=ChefEnCasa` con autenticación de Windows
(`ChefEnCasa.Api/appsettings.json`). Si tu SQL Server es una **instancia con nombre**, cambia `localhost`
por `localhost\NOMBRE_INSTANCIA` (el nombre se ve al conectarte en SSMS).

**Antes de migrar, respalda la BD** (en SSMS, en una consulta nueva):

```sql
BACKUP DATABASE ChefEnCasa TO DISK = 'C:\dev\ChefEnCasa_antes_migracion.bak';
```

> Si SQL Server no puede escribir en `C:\dev`, usa la carpeta de respaldos por defecto
> (clic derecho en la BD → Tareas → Copia de seguridad).

Aplica las migraciones pendientes:

```powershell
cd C:\dev\chefencasa-back
dotnet ef database update --project ChefEnCasa.Infraestructure --startup-project ChefEnCasa.Api
```

Para verificar, las dos últimas filas deben ser `..._ConfiguracionRecomendados` y `..._RolUsuario`:

```sql
SELECT MigrationId FROM ChefEnCasa.dbo.__EFMigrationsHistory ORDER BY MigrationId;
```

## 4. API

```powershell
cd C:\dev\chefencasa-back
dotnet test                                                     # opcional: los tests deben pasar
dotnet run --project ChefEnCasa.Api --launch-profile https
```

Queda en `https://localhost:7068`. La documentación interactiva está en `https://localhost:7068/swagger`.

**Autenticación:** todos los endpoints, salvo login, registro, verificación y recuperación de contraseña, piden el token.
En Swagger: llama a `POST /api/Usuario/login`, copia el `token` de la respuesta, pulsa **Authorize** y pégalo (sin "Bearer").

**Administrador:** `/api/Admin/*` exige el rol Admin. Para dártelo, ejecuta en SSMS y vuelve a iniciar sesión (el rol va en el token):

```sql
UPDATE ChefEnCasa.dbo.USUARIOS SET Rol = 'Admin' WHERE Email = 'tu-correo@ejemplo.com';
```

## 5. App (front)

En otra ventana de PowerShell:

```powershell
cd C:\dev\ChefEnCasaFront
npm ci
npm start
```

Abre `http://localhost:4200`. La app apunta a `https://localhost:7068/api` (`src/environments/environment.ts`).
Para verla como teléfono: F12 → icono de dispositivo móvil.

## 6. App en Android (opcional)

Necesitas **Android Studio** (`winget install --id Google.AndroidStudio -e`). Ábrelo una vez para que instale el SDK y crea un emulador
(Device Manager → Create device).

1. Levanta la API **por http** (el emulador no confía en el certificado de desarrollo):

   ```powershell
   cd C:\dev\chefencasa-back
   dotnet run --project ChefEnCasa.Api --launch-profile http
   ```

   Queda en `http://localhost:5080`. El emulador la ve como `http://10.0.2.2:5080`.

2. Compila la app para el teléfono y ábrela en Android Studio:

   ```powershell
   cd C:\dev\ChefEnCasaFront
   npm run movil:dev
   npm run android
   ```

3. En Android Studio, elige el emulador y pulsa ▶ (Run).

Cada vez que cambies código del front, repite `npm run movil:dev` y vuelve a pulsar ▶.

**Teléfono físico:** activa la depuración USB, conéctalo y elígelo en Android Studio. El teléfono no puede usar `10.0.2.2`:
- En `src/environments/environment.movil.ts` pon la IP del PC en tu red (`ipconfig` → IPv4), p. ej. `http://192.168.1.20:5080/api`.
- Levanta la API escuchando en la red: `dotnet run --project ChefEnCasa.Api --launch-profile http --urls http://0.0.0.0:5080`, y permite el acceso en el firewall de Windows si lo pregunta.

**Avisos de vencimiento:** la primera vez la app pide permiso para notificaciones. Para probarlos, agrega a la despensa algo que venza mañana:
el aviso de la víspera llega hoy a las 9:00 (si ya pasó, solo queda el del día).

**Build sin http de desarrollo:** `npm run movil:build` (usa `environment.prod.ts`). Para publicar, la API debe estar en un servidor con https.

**iOS:** requiere un Mac con Xcode. Ahí: `npx cap add ios`, `npm run movil:dev` y `npm run ios`.
En el simulador de iOS la API del Mac se ve como `localhost`: ajusta `environment.movil.ts` a `http://localhost:5080/api`.

## Problemas comunes

| Síntoma | Causa y solución |
|---|---|
| `A network-related or instance-specific error` al migrar o al iniciar la API | El servidor de la cadena de conexión no es el correcto. Usa el mismo nombre con el que te conectas en SSMS (`localhost`, `.` o `localhost\INSTANCIA`). |
| `Login failed for user` | La autenticación de Windows usa tu usuario actual: debe tener acceso a la BD (en SSMS: Seguridad → Inicios de sesión). |
| La app muestra "No pudimos conectar con el servidor" | La API no está corriendo, o el navegador no confía en el certificado: abre `https://localhost:7068/swagger` una vez y acéptalo, o repite `dotnet dev-certs https --trust`. |
| `npm install` falla con `edgesOut` | Bug de npm 10: usa `npm ci`, o `npx npm@11 install`. |
| `dotnet ef` no se reconoce | Cierra y abre PowerShell después de instalar la herramienta. |
| La API responde 401 en todo | Falta el token o la sesión se cerró. En la app, vuelve a iniciar sesión; en Swagger, usa **Authorize**. |
| La API responde 403 | El `usuarioId` de la petición no es el del token, o el endpoint es de administrador. |
| La API no arranca: `JwtSettings:Secret debe existir…` | Falta la clave en `appsettings.json` o tiene menos de 32 caracteres. |
| La app en el emulador no conecta | Usa `npm run movil:dev` (no `movil:build`) y levanta la API con `--launch-profile http`. |
