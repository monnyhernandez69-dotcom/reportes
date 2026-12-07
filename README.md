# Sistema de Reportes Institucionales

Aplicación web para que **alumnos, docentes y trabajadores** reporten fallas dentro de la institución (equipo de cómputo, red, electricidad, plomería, mobiliario…) y consulten su atención hasta que se resuelvan. El **administrador** asigna cada caso a un **técnico** (personal de atención), el técnico documenta la reparación y el reportante consulta el resultado y su historial.

| Capa | Tecnología | Carpeta |
|------|------------|---------|
| Interfaz (SPA) | Angular 22 · TypeScript · Bootstrap 5 · DataTables · Chart.js · SweetAlert2 | `frontend/` |
| API REST (MVC) | PHP 8 · CodeIgniter 4.7 (rutas, controladores, modelos, filtros) | `backend/` |
| Base de datos | MySQL 8 / MariaDB 10.4+ · base `reportes_institucionales` | `database/` |
| Documentación | Manual técnico, manual de usuario, instalación y publicación | `docs/` |

Angular se comunica con CodeIgniter mediante **Fetch API y JSON** (y `FormData` para adjuntar evidencias). CodeIgniter valida la sesión y los permisos **en cada solicitud**, incluso al descargar evidencias.

---

## Inicio rápido (Windows + XAMPP)

Requisitos: XAMPP con PHP 8.2+ (extensiones `intl`, `mbstring`, `mysqli`, `fileinfo`, `curl`), MySQL/MariaDB, Composer 2 y Node.js 20+.

```powershell
# 1. Dependencias
cd backend;  composer install
cd ..\frontend;  npm install

# 2. Configuración: copie la plantilla y en backend\.env reemplace <USUARIO_MYSQL> y
#    <CONTRASEÑA_MYSQL> (en XAMPP: root y vacía) y revise el puerto (3306 o 3307)
cd ..\backend;  copy .env.example .env

# 3. Base de datos (elija UNA opción)
#    a) Migraciones y datos iniciales de CodeIgniter:
& C:\xampp\mysql\bin\mysql.exe -u root -P 3306 -e "CREATE DATABASE reportes_institucionales CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci"
php spark migrate --all
php spark db:seed DatabaseSeeder
#    b) o importe database\reportes_institucionales.sql en phpMyAdmin

# 4. Ejecutar en desarrollo (dos terminales)
php spark serve --port 8080          # API  -> http://localhost:8080/api
cd ..\frontend;  npm start           # App  -> http://localhost:4200
```

Para publicar en Apache sin `ng serve`: `cd frontend; npx ng build`. La compilación se escribe en `backend/public/app/` y queda disponible en
`http://localhost/PROG_WEB/U4/Proyecto_final/backend/public/app/` (ver [docs/instalacion_y_publicacion.md](docs/instalacion_y_publicacion.md)).

## Publicación en Railway

Sistema en línea: **https://talented-rejoicing-production-495567fc.up.railway.app/login**

Railway construye la imagen con el `Dockerfile` de la raíz, que reúne Angular y CodeIgniter con Apache en un solo servicio. El sistema usa el servicio MySQL del proyecto mediante la red privada, y las evidencias se guardan en un volumen persistente. Los detalles están en [docs/instalacion_y_publicacion.md](docs/instalacion_y_publicacion.md#45-publicación-en-railway-configuración-actual).

## Cuentas de demostración

| Perfil | Correo | Contraseña |
|--------|--------|-----------|
| Administrador | `admin@demo.local` | `Admin2026!` |
| Personal de atención | `tecnico@demo.local` · `tecnico2@demo.local` | `Tecnico2026!` |
| Reportante (alumno) | `alumno@demo.local` | `Usuario2026!` |
| Reportante (docente) | `docente@demo.local` | `Usuario2026!` |
| Reportante (trabajador) | `trabajador@demo.local` | `Usuario2026!` |

Las contraseñas se guardan con `password_hash()` y se definen en `backend/.env` (`DEMO_PASSWORD_*`) antes de ejecutar el seeder. **Cámbielas o elimine estas cuentas antes de publicar.**

## Pruebas

```powershell
# Reiniciar la base con los datos de demostración
powershell -ExecutionPolicy Bypass -File scripts\reiniciar-base.ps1

# Prueba de integración de la API (104 comprobaciones: flujo completo, permisos, CRUD, filtros, archivos)
cd backend;  php tests\integracion\flujo_api.php

# Recorrido de la interfaz en Chrome (29 pasos, capturas en docs\capturas, exportaciones Excel/PDF)
powershell -ExecutionPolicy Bypass -File ..\scripts\reiniciar-base.ps1
cd ..\frontend;  npx ng build;  node e2e\recorrido.mjs
```

Ambas pruebas modifican datos; al terminar ejecute de nuevo `scripts\reiniciar-base.ps1`.

## Estructura

```
Proyecto_final/
├─ backend/                 CodeIgniter 4 (solo public/ es accesible desde la web)
│  ├─ app/Config/Routes.php       Rutas de la API y filtros por permiso
│  ├─ app/Controllers/Api/        Controladores REST (Auth, Reportes, Evidencias, Usuarios, Roles, Catálogos, Dashboard)
│  ├─ app/Models/                 Modelos (ReporteModel con filtros reutilizables)
│  ├─ app/Libraries/              GestorReportes (transacciones e historial), AlmacenEvidencias, Autorizacion
│  ├─ app/Filters/                AuthFilter, PermisoFilter, SolicitudApiFilter
│  ├─ app/Database/Migrations|Seeds
│  ├─ public/app/                 Compilación de producción de Angular
│  └─ tests/integracion/          Prueba de punta a punta de la API
├─ frontend/                Angular (src/app/core, shared, layout, paginas) + e2e/recorrido.mjs
├─ database/                SQL para phpMyAdmin y diagrama entidad-relación (.mmd, .svg, .png)
├─ docs/                    Documentación técnica, manual de usuario, instalación/publicación, U1–U4, capturas
├─ deploy/railway/          Apache, PHP y arranque del contenedor (usados por el Dockerfile)
├─ Dockerfile · railway.json
└─ scripts/                 reiniciar-base.ps1, verificar-publicacion.php
```

## Documentación

- [Documentación técnica](docs/documentacion_tecnica.md): arquitectura, API, base de datos, seguridad y aplicación de U1–U4
- [Manual de usuario](docs/manual_usuario.md): uso por perfil, con capturas
- [Instalación, ejecución y publicación](docs/instalacion_y_publicacion.md)
- [Diagrama entidad-relación](database/diagrama_er.png) · [SQL](database/reportes_institucionales.sql)
