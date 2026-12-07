# Documentación técnica

## 1. Arquitectura

```
 Navegador ── Angular (SPA, rutas con #) ──fetch() JSON / FormData──▶ CodeIgniter 4 (API REST) ──▶ MySQL
                │  servicios, guards, componentes        cookie de sesión HttpOnly  │ filtros auth + permiso
                │                                                                    │ controladores → modelos/librerías
                └──────── descarga de evidencias como Blob (fetch) ◀────────────────┘ writable/uploads (fuera de public)
```

- **Angular** presenta las vistas y no contiene reglas de seguridad: oculta menús y botones según los permisos que devuelve la API.
- **CodeIgniter** procesa las operaciones, valida los datos y verifica en **cada solicitud** la sesión, que la cuenta siga activa y los permisos del rol (`AuthFilter` vuelve a leerlos de la base).
- En desarrollo, `ng serve` reenvía `/api` a `http://localhost:8080` (`proxy.conf.json`) y en producción la SPA se publica en `backend/public/app/`. En ambos casos Angular y la API comparten origen y la cookie de sesión funciona sin CORS. Si se publican en dominios distintos, se usa `CORS_ORIGINS`.

## 2. Backend (CodeIgniter 4.7)

| Elemento | Archivo | Responsabilidad |
|----------|---------|-----------------|
| Rutas | `app/Config/Routes.php` | Grupo `api/`, verbos REST, filtro `auth` y `permiso:<clave>` por ruta |
| Filtros | `app/Filters/AuthFilter.php` | Sesión válida y cuenta activa en cada solicitud (401) |
| | `app/Filters/PermisoFilter.php` | Permiso del rol (403) |
| | `app/Filters/SolicitudApiFilter.php` | Exige `X-Requested-With` en escrituras (anti-CSRF) y `Cache-Control: no-store` |
| Controladores | `app/Controllers/Api/*` | `ApiController` (formato JSON, validación), `Auth`, `Reportes`, `Evidencias`, `Catalogos`, `CatalogosAdmin`, `Usuarios`, `Roles`, `Dashboard` |
| Modelos | `app/Models/*` | Un modelo por tabla; `ReporteModel::consultar()` concentra búsqueda y filtros (listados e informes) |
| Librerías | `GestorReportes` | Reglas de negocio y **transacciones** (folio, cambios de estado + historial, asignación, seguimiento) |
| | `AlmacenEvidencias` | Validación de tipo real (finfo), extensión, tamaño y número de archivos; nombres aleatorios en `writable/` |
| | `Autorizacion` | Usuario y permisos de la solicitud actual (servicio compartido) |
| Migraciones / seeders | `app/Database/*` | Esquema completo y datos iniciales |

Formato de respuesta: `{"ok": true, "data": …, "mensaje": "…"}` o `{"ok": false, "mensaje": "…", "errores": {"campo": "…"}}` con códigos 400, 401, 403, 404, 409, 422 o 429.

### Endpoints

| Método y ruta | Permiso | Descripción |
|---------------|---------|-------------|
| `POST api/auth/login` · `POST api/auth/logout` · `GET api/auth/me` · `POST api/auth/password` | — / sesión | Sesión compartida por los tres perfiles (máx. 10 intentos por minuto) |
| `GET api/catalogos` · `GET api/edificios/{id}/areas` | sesión | Catálogos activos y áreas por edificio |
| `GET api/reportes?ambito=propios\|asignados\|todos&filtros` | ver_propios / ver_asignados / ver_todos | Listado según el perfil |
| `GET api/reportes/resumen?ambito=` | ídem | Conteo por estado para «Inicio» |
| `POST api/reportes` (multipart) | reportes.crear | Alta con evidencias, folio y estado Pendiente |
| `GET api/reportes/{id}` | ver_* + acceso al reporte | Detalle, historial, comentarios, seguimientos, evidencias, asignaciones y acciones permitidas |
| `POST api/reportes/{id}/comentarios` (multipart) | reportes.comentar + acceso | Comentario y/o evidencias |
| `POST api/reportes/{id}/asignar` | reportes.asignar | Asigna o reasigna; Pendiente → Asignado |
| `POST api/reportes/{id}/estado` | cambiar_estado + responsable o admin | Cambio de estado con historial |
| `POST api/reportes/{id}/prioridad` | cambiar_prioridad + responsable o admin | Cambio de prioridad |
| `POST api/reportes/{id}/seguimientos` (multipart) | seguimientos.registrar + responsable | Acción realizada, minutos, evidencias y estado opcional |
| `GET api/seguimientos/mios` | seguimientos.registrar | Bitácora del técnico |
| `GET api/evidencias/{id}[?descargar=1]` | ver_* + acceso al reporte | Archivo protegido |
| `GET api/dashboard` · `GET api/informes?filtros` | dashboard.ver · informes.ver | Estadísticas y datos para exportar |
| `GET/POST api/usuarios` · `PUT api/usuarios/{id}` · `PATCH api/usuarios/{id}/estado` · `GET api/responsables` | usuarios.gestionar / reportes.asignar | Cuentas (activar/desactivar) |
| `GET/POST api/roles` · `PUT/DELETE api/roles/{id}` | roles.gestionar | Roles y matriz de permisos |
| `GET/POST api/catalogos/{tipo}` · `PUT/DELETE api/catalogos/{tipo}/{id}` | catalogos.gestionar | CRUD de edificios, áreas, categorías, prioridades y estados |

Filtros de listados e informes: `q` (folio, título o descripción), `estado_id`, `prioridad_id`, `categoria_id`, `edificio_id`, `area_id`, `tecnico_id` (o `sin`), `desde`, `hasta` y `abiertos=1`.

## 3. Base de datos

Diagrama: [`database/diagrama_er.png`](../database/diagrama_er.png) (fuente Mermaid: `diagrama_er.mmd`).

- **Seguridad:** `roles`, `permisos`, `rol_permiso` y `usuarios` (contraseña con `password_hash`, campo `activo`).
- **Catálogos:** `edificios`, `areas` (única por edificio), `categorias`, `prioridades` y `estados` (`es_final`, `uso_atencion`).
- **Operación:** `reportes` (folio único), `asignaciones` (historial de responsables, una activa), `comentarios`, `seguimientos`, `evidencias` (ligadas al reporte y opcionalmente a un comentario o seguimiento) e `historial_estados` (anterior, nuevo, usuario y fecha).

Reglas implementadas:

1. **El área pertenece al edificio.** `GestorReportes` lo valida en el servidor (422), y la base lo garantiza además con la clave foránea compuesta `reportes(area_id, edificio_id) → areas(id, edificio_id)`.
2. **Cambio de estado e historial en una transacción.** `GestorReportes::aplicarCambioEstado()` actualiza el reporte e inserta en `historial_estados` dentro de la misma transacción, con un bloqueo de fila `SELECT … FOR UPDATE`. Si algo falla se revierte todo y se borran los archivos ya guardados.
3. **Folio único:** `REP-AAAA-NNNNN`, generado a partir del id dentro de la transacción del alta, con índice `UNIQUE`.
4. **Protección de registros vinculados.** Las claves foráneas usan `ON DELETE RESTRICT`. El CRUD cuenta las referencias antes de eliminar y responde 409 «desactívelo para conservar el historial». La categoría «Jardinería» se siembra sin reportes para demostrar la eliminación. Los estados `pendiente`, `asignado` y `solucionado` los usa el sistema y no se eliminan.
5. **Usuarios:** no se eliminan (conservan su historial); se activan o desactivan, y la desactivación cierra sus sesiones abiertas en la siguiente solicitud.

## 4. Seguridad

| Riesgo | Medida |
|--------|--------|
| Acceso indebido a datos | Permisos por rol verificados en cada ruta y acceso por reporte (dueño, responsable vigente o administrador), también en evidencias |
| Contraseñas | `password_hash()` / `password_verify()`, rehash automático y límite de intentos por IP |
| Sesión | Cookie `HttpOnly` con `SameSite=Lax`, regenerada al iniciar sesión; `cookie.secure = true` en HTTPS |
| CSRF | Las escrituras exigen la cabecera `X-Requested-With`, que un formulario externo no puede enviar sin CORS |
| Archivos | Tipo MIME real (finfo) + extensión + `getimagesize` para imágenes; máx. 5 MB y 5 archivos; nombre aleatorio; guardados en `writable/` (fuera de la web); se sirven con `nosniff` y CSP `sandbox` |
| Inyección SQL | Query Builder con parámetros enlazados |
| XSS | Angular escapa las plantillas; el HTML generado para DataTables pasa por `esc()` |
| Exposición de archivos | `.htaccess` en la raíz y en `backend/` bloquea todo salvo `backend/public/` (se verificó: `.env` responde 403) |
| Configuración | Variables de entorno en `backend/.env` (excluido de git; plantilla en `.env.example`) |

## 5. Frontend (Angular 22, componentes standalone y signals)

- `core/`: `ApiService` (Fetch), `AuthService`, guards (`authGuard`, `invitadoGuard`, `permisoGuard`), servicios de dominio, modelos y formato.
- `shared/`: componentes reutilizables (`tabla-datos` con DataTables y exportación, `grafica` con Chart.js, `filtros-reportes`, `selector-archivos`, `lista-evidencias`, `linea-tiempo`, `tarjeta-dato`, `etiqueta` y `encabezado`).
- `layout/shell.ts`: barra superior y menú lateral que se genera a partir de los permisos (en móvil es un offcanvas).
- `paginas/`: login, inicio, reportante (nuevo reporte, mis reportes), detalle compartido, atención (reportes asignados, seguimiento) y administración (dashboard, todos los reportes, usuarios, roles, catálogos e informes).
- Todas las pantallas se cargan bajo demanda. pdfmake y JSZip solo se descargan al abrir una tabla con exportación (la carga inicial transfiere ≈150 kB).

## 6. Aplicación de las unidades

### U1 · Angular
SPA con componentes standalone, **rutas** con carga diferida y `data.permisos`, **guards** de autenticación y permisos, **formularios reactivos** con validación (`nuevo-reporte`, `usuarios`, `login`) y de plantilla (`detalle-reporte`, `roles`), **servicios** inyectables, **signals/computed** para el estado y la detección de cambios sin zone.js, y **componentes reutilizables** con `input()`, `output()` y `model()` (por ejemplo, `app-selector-archivos [(archivos)]`). El control de flujo usa `@if`, `@for` y `@switch`.

### U2 · Fetch API y JSON
`core/api.service.ts` centraliza `fetch()` con `credentials: 'include'`, cabeceras `Accept`/`Content-Type: application/json` y `X-Requested-With`, `JSON.stringify` en el envío y `response.json()` en la recepción. Convierte los errores HTTP en `ErrorApi` con los errores por campo. Los archivos viajan en **FormData** (`evidencias[]`) en la misma solicitud que los datos, y las evidencias protegidas se descargan con `fetch` → `Blob` → `URL.createObjectURL`. Los mensajes y confirmaciones usan SweetAlert2.

### U3 · MVC
- **Modelo:** clases `Model` de CodeIgniter y librerías de negocio (`GestorReportes`), con migraciones como definición del esquema.
- **Controlador:** `app/Controllers/Api/*`. Recibe la solicitud, valida, delega en el modelo o la librería y responde JSON.
- **Vista:** la vista es la SPA de Angular, que consume JSON. Así, la presentación queda separada por completo del procesamiento.

El flujo es Ruta → Filtros → Controlador → Modelo/Librería → Respuesta JSON → Componente Angular.

### U4 · CodeIgniter 4
Rutas agrupadas con verbos REST y placeholders (`(:num)`, catálogos con alternativas), **filtros** propios con argumentos (`permiso:reportes.asignar`), **Validation** con reglas y mensajes en español (`is_unique` con placeholder `{id}`, `is_not_unique`, `in_list`), **Query Builder** y transacciones, **migraciones** y **seeders**, **servicios** propios en `Config\Services` (`autorizacion`, `evidencias`, `gestorReportes`), **Session**, **Throttler**, **UploadedFile**, configuración **CORS** y entorno mediante `.env`.

## 7. Verificación realizada

| Prueba | Resultado |
|--------|-----------|
| `php backend/tests/integracion/flujo_api.php` | 104/104 comprobaciones: flujo completo, permisos entre perfiles, CRUD, filtros, informes, validación de archivos, transacciones, desactivación inmediata de cuentas, cambios de permisos |
| `node frontend/e2e/recorrido.mjs` (Chrome) | 29 pasos sin errores de consola, incluidas la descarga real de Excel y PDF y la vista móvil |
| `npx ng build` (producción) | Correcta: 787 kB iniciales (≈152 kB transferidos), dentro del presupuesto |
| Importación de `database/reportes_institucionales.sql` en una base temporal | 16 tablas y 25 claves foráneas |
| `.htaccess` en Apache | `.env`, código, SQL y `README` → 403; `backend/public/app` → 200 |
