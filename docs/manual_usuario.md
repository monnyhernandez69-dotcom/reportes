# Manual de usuario

El sistema permite reportar fallas de la institución y dar seguimiento a su atención. Todos los usuarios entran por la misma pantalla de inicio de sesión, y el menú lateral muestra únicamente las opciones que el rol de cada uno tiene permitidas.

| Perfil | Qué puede hacer |
|--------|-----------------|
| **Reportante** (alumno, docente, trabajador) | Crear reportes, consultar los propios, comentar y adjuntar evidencias |
| **Personal de atención** (técnico) | Atender los reportes que tiene asignados, registrar reparaciones y cambiar estado o prioridad |
| **Administrador** | Ver todos los reportes, asignar responsables y gestionar usuarios, roles, catálogos e informes |

## 1. Iniciar sesión

![Inicio de sesión](capturas/01-login.png)

1. Escriba su correo y contraseña y pulse **Iniciar sesión**.
2. Después de 10 intentos fallidos en un minuto, el sistema pide esperar antes de volver a intentarlo.
3. Para cambiar la contraseña, entre a **Mi perfil** desde el menú del usuario (esquina superior derecha). Desde ese mismo menú se cierra la sesión.

En celulares, el menú se abre con el botón ☰:

<img src="capturas/20-movil-inicio.png" width="260" alt="Inicio en celular"> <img src="capturas/21-movil-menu.png" width="260" alt="Menú en celular">

## 2. Reportante

### Inicio
Muestra cuántos de sus reportes están en cada estado y los más recientes.

![Inicio del reportante](capturas/02-inicio-reportante.png)

### Nuevo reporte
1. Escriba un **título** breve y elija **edificio**, **área**, **categoría** y **prioridad**. La lista de áreas cambia según el edificio elegido.
2. Describa la falla con al menos 10 caracteres.
3. (Opcional) Adjunte hasta 5 evidencias de 5 MB como máximo cada una, en formato JPG, PNG, WEBP, GIF, PDF, DOCX, XLSX o TXT.
4. Pulse **Enviar reporte**. El sistema genera un **folio único** (por ejemplo, `REP-2026-00015`) y registra el reporte en estado **Pendiente**.

![Nuevo reporte](capturas/03-nuevo-reporte.png)
![Folio generado](capturas/04-folio-generado.png)

### Mis reportes
Lista únicamente sus reportes. Puede buscarlos, filtrarlos por estado, prioridad, edificio o fechas, y abrir el detalle de cada uno.

![Mis reportes](capturas/14-mis-reportes.png)

### Detalle del reporte
Muestra los datos, el responsable asignado, el **historial de estados**, los **comentarios**, las reparaciones registradas y las **evidencias** (que se pueden ver o descargar). Desde aquí también puede agregar comentarios con archivos.

![Detalle pendiente](capturas/05-detalle-pendiente.png)
![Detalle solucionado](capturas/13-detalle-solucionado.png)

## 3. Personal de atención

### Inicio
Resume los reportes que tiene asignados según su estado.

![Inicio del técnico](capturas/09-inicio-atencion.png)

### Reportes
Lista solo los reportes **asignados a usted**. Puede filtrarlos (por ejemplo, solo los abiertos) y abrir cada uno.

![Reportes asignados](capturas/10-reportes-asignados.png)

### Atender un reporte
En el detalle del reporte:

- **Registrar reparación:** describa la acción realizada y el tiempo invertido, adjunte evidencias y, si quiere, cambie el estado (En proceso, En espera o Solucionado).
- **Cambiar estado** o **prioridad:** cada cambio queda en el historial con su fecha y el usuario que lo hizo.
- **Comentar:** escriba un mensaje para el reportante.

![Registrar reparación](capturas/11-registrar-reparacion.png)

### Seguimiento
Bitácora de todas las reparaciones que ha registrado, con el folio, la acción, el tiempo y el estado resultante.

![Seguimiento](capturas/12-seguimiento.png)

## 4. Administrador

### Dashboard
Indicadores (reportes totales, abiertos, sin asignar, solucionados y tiempo promedio de atención) y gráficas por estado, categoría, edificio y mes.

![Dashboard](capturas/06-dashboard.png)

### Todos los reportes
Tabla con búsqueda, orden, paginación y exportación. Desde aquí se **asigna o reasigna** el responsable: al asignar un reporte pendiente, su estado pasa a **Asignado**. El detalle también permite cambiar el estado y la prioridad.

![Todos los reportes](capturas/07-todos-los-reportes.png)
![Asignar responsable](capturas/08-asignar-responsable.png)

### Usuarios
Alta y edición de cuentas (nombre, correo, tipo, rol y contraseña). Las cuentas **se activan o desactivan** en lugar de eliminarse para conservar su historial. Una cuenta desactivada pierde el acceso de inmediato.

![Usuarios](capturas/15-usuarios.png)

### Roles y permisos
Cree roles y marque los permisos que tendrá cada uno. El **perfil** del rol (Reportante, Atención o Administración) define la pantalla de inicio. Los roles del sistema y los que tienen usuarios asignados no se pueden eliminar.

![Roles y permisos](capturas/16-roles-permisos.png)

### Catálogos
Administra edificios, áreas, categorías, prioridades y estados. Un registro que ya se usa en reportes **no se puede eliminar** y el sistema propone desactivarlo; uno sin uso, como la categoría *Jardinería* de los datos de demostración, sí se elimina.

![Catálogos](capturas/17-catalogos.png)
![Eliminar categoría sin reportes](capturas/18-eliminar-categoria.png)

### Informes
Aplique filtros (fechas, estado, prioridad, categoría, edificio, área, responsable) y pulse **Generar**. Los botones **Excel** y **PDF** exportan exactamente los registros filtrados, y el archivo incluye los filtros aplicados en su encabezado. Ejemplos: [Excel](capturas/Informe_de_reportes_institucionales_ejemplo.xlsx) · [PDF](capturas/Informe_de_reportes_institucionales_ejemplo.pdf).

![Informes](capturas/19-informes.png)

## 5. Estados de un reporte

```
Pendiente ──asignar──▶ Asignado ──▶ En proceso ◀──▶ En espera
                                        │
                                        ▼
                                   Solucionado          (Cancelado: el administrador puede cancelar un reporte abierto)
```

Solucionado y Cancelado son estados **finales**. El personal de atención ya no puede modificar un reporte cerrado; solo el administrador puede reabrirlo cambiando su estado.

## 6. Cuentas de demostración

| Perfil | Correo | Contraseña |
|--------|--------|-----------|
| Administrador | admin@demo.local | Admin2026! |
| Personal de atención | tecnico@demo.local | Tecnico2026! |
| Reportante | alumno@demo.local · docente@demo.local · trabajador@demo.local | Usuario2026! |
