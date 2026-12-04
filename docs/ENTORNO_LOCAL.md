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

Para verificar, las dos últimas filas deben ser `..._PerfilSaludDatosFisicos` y `..._ConfiguracionRecomendados`:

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

## 5. App (front)

En otra ventana de PowerShell:

```powershell
cd C:\dev\ChefEnCasaFront
npm ci
npm start
```

Abre `http://localhost:4200`. La app apunta a `https://localhost:7068/api` (`src/environments/environment.ts`).
Para verla como teléfono: F12 → icono de dispositivo móvil.

## Problemas comunes

| Síntoma | Causa y solución |
|---|---|
| `A network-related or instance-specific error` al migrar o al iniciar la API | El servidor de la cadena de conexión no es el correcto. Usa el mismo nombre con el que te conectas en SSMS (`localhost`, `.` o `localhost\INSTANCIA`). |
| `Login failed for user` | La autenticación de Windows usa tu usuario actual: debe tener acceso a la BD (en SSMS: Seguridad → Inicios de sesión). |
| La app muestra "No pudimos conectar con el servidor" | La API no está corriendo, o el navegador no confía en el certificado: abre `https://localhost:7068/swagger` una vez y acéptalo, o repite `dotnet dev-certs https --trust`. |
| `npm install` falla con `edgesOut` | Bug de npm 10: usa `npm ci`, o `npx npm@11 install`. |
| `dotnet ef` no se reconoce | Cierra y abre PowerShell después de instalar la herramienta. |
