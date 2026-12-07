# Instalación, ejecución y publicación

## 1. Requisitos

| Componente | Versión | Notas |
|------------|---------|-------|
| XAMPP (Apache + PHP) | PHP 8.2 o superior | Extensiones `intl`, `mbstring`, `mysqli`, `fileinfo`, `curl` y `zip` (para Composer) |
| MySQL / MariaDB | MySQL 8 o MariaDB 10.4+ | Puerto 3306 o 3307 según su instalación |
| Composer | 2.x | Dependencias de CodeIgniter |
| Node.js | 20 o superior | Compilación de Angular |

### Habilitar `intl` en XAMPP
CodeIgniter 4 necesita la extensión `intl`.

1. Abra `C:\xampp\php\php.ini` y quite el `;` de las líneas `extension=intl` y `extension=zip`.
2. **Reinicie Apache** desde el panel de XAMPP (Stop → Start). Si no lo reinicia, la API responde *Class "Locale" not found*.
3. Para comprobarlo, ejecute `php -m | findstr intl`.

### Puerto de MySQL
Revise el puerto de su instancia, ya sea en el panel de XAMPP o en `C:\xampp\mysql\bin\my.ini` (`port=`), y escríbalo en `backend/.env` en la línea `database.default.port`. El proyecto utiliza **su propia base**, `reportes_institucionales`, independiente de otras prácticas.

## 2. Instalación local

```powershell
cd C:\xampp\htdocs\PROG_WEB\U4\Proyecto_final

# Backend
cd backend
composer install
copy .env.example .env          # reemplace <USUARIO_MYSQL>/<CONTRASEÑA_MYSQL> y ajuste el puerto

# Base de datos - opción A: migraciones y seeders
& C:\xampp\mysql\bin\mysql.exe -u root -P 3306 -e "CREATE DATABASE IF NOT EXISTS reportes_institucionales CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci"
php spark migrate --all
php spark db:seed DatabaseSeeder

# Base de datos - opción B: phpMyAdmin → Importar → database/reportes_institucionales.sql
#   (el script crea la base, las tablas y los datos de demostración)

# Frontend
cd ..\frontend
npm install
```

Para dejar la base como recién instalada: `powershell -ExecutionPolicy Bypass -File scripts\reiniciar-base.ps1`. El script borra los datos y las evidencias subidas.

## 3. Ejecución

### Modo desarrollo (dos terminales)

```powershell
cd backend;  php spark serve --port 8080     # API en http://localhost:8080/api
cd frontend; npm start                        # Angular en http://localhost:4200 (reenvía /api al puerto 8080)
```

### Modo producción local con Apache de XAMPP

```powershell
cd frontend
npx ng build        # genera backend/public/app/
```

Abra `http://localhost/PROG_WEB/U4/Proyecto_final/backend/public/` (redirige a `app/`). En esta configuración Angular y la API comparten la carpeta `backend/public`: la aplicación llama a `../api`, que `.htaccess` dirige a `index.php`. En `backend/.env` actualice `app.baseURL` a `'http://localhost/PROG_WEB/U4/Proyecto_final/backend/public/'`.

Los `.htaccess` de la raíz del proyecto y de `backend/` bloquean el acceso web a todo lo que no esté dentro de `backend/public/`, como `.env`, el código, el SQL o `writable/`.

## 4. Publicación en un servidor

### 4.1 Estructura recomendada

```
/var/www/reportes/            (o la carpeta del hosting)
├─ app/ system/ vendor/ writable/ .env      ← fuera de la raíz web
└─ public/                                  ← DocumentRoot del dominio
   ├─ index.php  .htaccess
   └─ app/                                  ← compilación de Angular
```

1. Suba el contenido de `backend/` sin `tests/`. Si el hosting no ejecuta Composer, incluya también `vendor/` (generado con `composer install --no-dev --optimize-autoloader`).
2. Configure el **DocumentRoot** en `public/`. Si no es posible (por ejemplo, en un hosting compartido con `public_html`), copie ahí el contenido de `public/` y ajuste en `public_html/index.php` la ruta hacia `app/Config/Paths.php`.
3. Compile Angular con `npx ng build`. El resultado ya se escribe en `backend/public/app/`.
4. Dé permisos de escritura sobre `writable/` al usuario del servidor web, por ejemplo `chown -R www-data writable` y `chmod -R 775 writable`.

### 4.2 `.env` de producción

```ini
CI_ENVIRONMENT = production
app.baseURL = 'https://reportes.su-dominio.edu.mx/'
app.forceGlobalSecureRequests = true

database.default.hostname = localhost
database.default.database = reportes_institucionales
database.default.username = reportes_app        # usuario dedicado, no root
database.default.password = 'contraseña-segura'
database.default.port = 3306

cookie.secure = true          # obligatorio con HTTPS
cookie.samesite = 'Lax'
CORS_ORIGINS = ''             # vacío si Angular se sirve desde el mismo dominio
```

- Con `production`, los errores no se muestran al usuario y se registran en `writable/logs/`.
- Si Angular se publica en **otro dominio**, por ejemplo en un CDN, escriba ese origen en `CORS_ORIGINS`, cambie `apiUrl` en `frontend/src/environments/environment.ts` por la URL absoluta de la API y configure `cookie.samesite = 'None'` junto con `cookie.secure = true`.

### 4.3 Base de datos

1. Cree la base `reportes_institucionales` y un usuario con permisos sobre ella:
   ```sql
   CREATE USER 'reportes_app'@'localhost' IDENTIFIED BY 'contraseña-segura';
   GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES, LOCK TABLES ON reportes_institucionales.* TO 'reportes_app'@'localhost';
   ```
2. Importe `database/reportes_institucionales.sql`, o bien ejecute `php spark migrate --all` y después `php spark db:seed CatalogosSeeder` y `php spark db:seed SeguridadSeeder`.
3. **Cuentas de demostración:** no ejecute `UsuariosDemoSeeder` ni `ReportesDemoSeeder` en producción. Si importó el SQL, cambie de inmediato la contraseña del administrador desde **Mi perfil**, cree las cuentas reales y desactive las de `@demo.local`.

### 4.4 Evidencias

- Se guardan en `writable/uploads/evidencias/AAAA/MM/` con nombres aleatorios, fuera de la raíz web. Solo se descargan a través de `api/evidencias/{id}`, que comprueba los permisos.
- El límite de tamaño se define con `EVIDENCIAS_MAX_KB`. Verifique que `upload_max_filesize` y `post_max_size` de `php.ini` sean mayores, por ejemplo 8M y 30M.
- **Respaldo:** incluya `writable/uploads/` junto con el volcado de la base, ya que los archivos y sus registros deben restaurarse juntos.
  ```bash
  mysqldump -u reportes_app -p --single-transaction reportes_institucionales > respaldo.sql
  tar czf evidencias.tgz writable/uploads
  ```

### 4.5 Publicación en Railway (configuración actual)

El servicio de la aplicación se construye con el `Dockerfile` de la raíz, que hace tres cosas:

1. Compila Angular con `npx ng build --configuration railway`. En esta configuración la base es `/`, la API se llama en la ruta relativa `/api` y las rutas no usan `#`.
2. Instala las dependencias de CodeIgniter con `composer install --no-dev`.
3. Arma una imagen de PHP 8.4 con Apache ([deploy/railway/apache.conf](../deploy/railway/apache.conf)). En ella, `/api/...` va a CodeIgniter, los archivos reales de Angular se sirven tal cual y cualquier otra ruta (`/login`, `/reportes/15`) devuelve `index.html`. Apache escucha en el puerto que asigna Railway (`PORT`).

Al arrancar, [deploy/railway/iniciar.sh](../deploy/railway/iniciar.sh) ejecuta `php spark db:preparar`:

- Si la base está vacía, ejecuta las migraciones y los seeders; los datos de demostración solo se cargan con `SEMBRAR_DEMO=1`.
- Si ya está instalada, aplica únicamente las migraciones pendientes y conserva los registros.

La configuración de XAMPP no cambia: `npx ng build` sigue generando `backend/public/app/` con rutas `#` y la API en `../api`.

| Elemento en Railway | Valor |
|---------------------|-------|
| Variables del servicio | `database_default_hostname/port/database/username/password` = `${{MySQL.MYSQLHOST}}`, `${{MySQL.MYSQLPORT}}`, … (conexión privada `mysql.railway.internal`), `app_baseURL`, `PROXY_IPS`, `SEMBRAR_DEMO` |
| Variables fijas en la imagen | `CI_ENVIRONMENT=production`, `cookie_secure=true`, límites de evidencias (ver `Dockerfile`) |
| Volumen | Montado en `/var/www/backend/writable/uploads`: las evidencias se conservan entre reinicios y despliegues |
| Healthcheck | `GET /api/salud` comprueba PHP y MySQL (`railway.json`) |

Verificación después de cada despliegue:

```powershell
php scripts\verificar-publicacion.php https://<dominio>                 # API, MySQL, login, alta y consulta de un reporte con evidencia
cd frontend; node e2e\verificar-railway.mjs https://<dominio> <folio> <id>   # interfaz en Chrome
```

> Railway dejará de leer `railway.json` el 2027-01-01. A partir de esa fecha el `Dockerfile` se seguirá detectando de forma automática; para conservar el healthcheck, migre con `railway config migrate --apply` y después `railway config migrate cutover`.

### 4.6 Lista de verificación

- [ ] HTTPS activo y `cookie.secure = true`
- [ ] `CI_ENVIRONMENT = production`
- [ ] Sin acceso web a `.env`, `app/` ni `writable/` (pruebe abrir `https://dominio/.env`: debe dar 403 o 404)
- [ ] Contraseñas de demostración cambiadas o cuentas desactivadas
- [ ] `writable/` con permisos de escritura y respaldo programado
- [ ] `npx ng build` ejecutado con la versión final
