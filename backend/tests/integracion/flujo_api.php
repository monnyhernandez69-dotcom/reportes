<?php

/**
 * Prueba de integración de punta a punta contra la API en ejecución y la base de datos real.
 *
 * Uso (desde backend/):
 *   php spark migrate:refresh --all -f && php spark db:seed DatabaseSeeder
 *   php spark serve --port 8080           (en otra terminal)
 *   php tests/integracion/flujo_api.php [http://localhost:8080/api]
 *
 * La prueba modifica datos (crea reportes, usuarios y elimina la categoría «Jardinería»).
 * Al terminar, vuelva a ejecutar migrate:refresh y db:seed para dejar la base limpia.
 */

declare(strict_types=1);

$API = rtrim($argv[1] ?? 'http://localhost:8080/api', '/');
$tmp = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'flujo_api_' . getmypid();
@mkdir($tmp);

$aprobadas = 0;
$fallidas  = [];

function comprobar(string $descripcion, bool $condicion, string $detalle = ''): void
{
    global $aprobadas, $fallidas;
    if ($condicion) {
        $aprobadas++;
        echo "  [OK]    {$descripcion}\n";
    } else {
        $fallidas[] = $descripcion;
        echo "  [FALLA] {$descripcion}" . ($detalle !== '' ? " -> {$detalle}" : '') . "\n";
    }
}

function seccion(string $titulo): void
{
    echo "\n== {$titulo}\n";
}

/**
 * Cliente con su propia cookie de sesión.
 */
final class Cliente
{
    private string $cookies;

    public function __construct(private string $api, string $nombre)
    {
        global $tmp;
        $this->cookies = $tmp . DIRECTORY_SEPARATOR . $nombre . '.txt';
        @unlink($this->cookies);
    }

    /**
     * @return array{0:int,1:array|null,2:string,3:array<string,string>}
     */
    public function pedir(string $metodo, string $ruta, mixed $cuerpo = null, bool $cabeceraAjax = true, bool $multipart = false): array
    {
        $ch = curl_init($this->api . '/' . ltrim($ruta, '/'));
        $cabeceras = ['Accept: application/json'];
        if ($cabeceraAjax) {
            $cabeceras[] = 'X-Requested-With: XMLHttpRequest';
        }
        $respCabeceras = [];
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST  => $metodo,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_COOKIEJAR      => $this->cookies,
            CURLOPT_COOKIEFILE     => $this->cookies,
            CURLOPT_HEADERFUNCTION => static function ($c, $linea) use (&$respCabeceras) {
                $partes = explode(':', $linea, 2);
                if (count($partes) === 2) {
                    $respCabeceras[strtolower(trim($partes[0]))] = trim($partes[1]);
                }
                return strlen($linea);
            },
        ]);
        if ($cuerpo !== null) {
            if ($multipart) {
                curl_setopt($ch, CURLOPT_POSTFIELDS, $cuerpo);
            } else {
                $cabeceras[] = 'Content-Type: application/json';
                curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($cuerpo));
            }
        }
        curl_setopt($ch, CURLOPT_HTTPHEADER, $cabeceras);
        $texto  = (string) curl_exec($ch);
        $codigo = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);

        return [$codigo, json_decode($texto, true), $texto, $respCabeceras];
    }

    public function get(string $ruta): array { return $this->pedir('GET', $ruta); }
    public function post(string $ruta, mixed $c = null): array { return $this->pedir('POST', $ruta, $c ?? []); }
    public function put(string $ruta, mixed $c): array { return $this->pedir('PUT', $ruta, $c); }
    public function patch(string $ruta, mixed $c): array { return $this->pedir('PATCH', $ruta, $c); }
    public function delete(string $ruta): array { return $this->pedir('DELETE', $ruta); }
    public function multipart(string $ruta, array $campos): array { return $this->pedir('POST', $ruta, $campos, true, true); }

    public function login(string $email, string $password): array
    {
        return $this->post('auth/login', ['email' => $email, 'password' => $password]);
    }
}

// ---------------- Archivos de prueba ----------------
$png = $tmp . DIRECTORY_SEPARATOR . 'falla.png';
file_put_contents($png, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg=='));
$pdf = $tmp . DIRECTORY_SEPARATOR . 'reparacion.pdf';
file_put_contents($pdf, "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 0/Kids[]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");
$falso = $tmp . DIRECTORY_SEPARATOR . 'virus.png';
file_put_contents($falso, "<?php echo 'esto no es una imagen'; ?>");
$grande = $tmp . DIRECTORY_SEPARATOR . 'grande.pdf';
file_put_contents($grande, "%PDF-1.4\n" . str_repeat('0', 6 * 1024 * 1024));

$archivo = static fn (string $ruta, string $mime, ?string $nombre = null) => new CURLFile($ruta, $mime, $nombre ?? basename($ruta));

$alumno   = new Cliente($API, 'alumno');
$admin    = new Cliente($API, 'admin');
$tecnico  = new Cliente($API, 'tecnico');
$tecnico2 = new Cliente($API, 'tecnico2');
$docente  = new Cliente($API, 'docente');
$anonimo  = new Cliente($API, 'anonimo');

// =====================================================================
seccion('Autenticación');
[$c] = $anonimo->get('reportes?ambito=propios');
comprobar('Sin sesión, la API responde 401', $c === 401, (string) $c);
[$c] = $anonimo->login('alumno@demo.local', 'incorrecta');
comprobar('Contraseña incorrecta: 401', $c === 401, (string) $c);
[$c, $j] = $alumno->login('alumno@demo.local', 'Usuario2026!');
comprobar('Login del reportante', $c === 200 && ($j['data']['perfil'] ?? '') === 'reportante', (string) $c);
[$c, $j] = $admin->login('admin@demo.local', 'Admin2026!');
comprobar('Login del administrador', $c === 200 && ($j['data']['perfil'] ?? '') === 'admin', (string) $c);
[$c, $j] = $tecnico->login('tecnico@demo.local', 'Tecnico2026!');
comprobar('Login del personal de atención', $c === 200 && ($j['data']['perfil'] ?? '') === 'atencion', (string) $c);
[$c] = $tecnico2->login('tecnico2@demo.local', 'Tecnico2026!');
comprobar('Login de un segundo técnico', $c === 200, (string) $c);
[$c, $j] = $alumno->get('auth/me');
comprobar('auth/me devuelve los permisos del rol', $c === 200 && in_array('reportes.crear', $j['data']['permisos'] ?? [], true));
[$c] = $alumno->pedir('POST', 'auth/password', ['actual' => 'x', 'nueva' => 'y', 'confirmar' => 'y'], false);
comprobar('Escritura sin cabecera X-Requested-With: 400 (protección CSRF)', $c === 400, (string) $c);

// =====================================================================
seccion('Catálogos y validación de ubicación');
[$c, $j] = $alumno->get('catalogos');
$cat = $j['data'] ?? [];
comprobar('Catálogos para formularios', $c === 200 && count($cat['edificios'] ?? []) >= 5);
$edificioB = array_values(array_filter($cat['edificios'], static fn ($e) => $e['clave'] === 'B'))[0];
$edificioA = array_values(array_filter($cat['edificios'], static fn ($e) => $e['clave'] === 'A'))[0];
[$c, $j] = $alumno->get("edificios/{$edificioB['id']}/areas");
$areasB = $j['data'] ?? [];
comprobar('Al seleccionar un edificio se cargan sus áreas', $c === 200 && count($areasB) === 4);
$areaLab = array_values(array_filter($areasB, static fn ($a) => $a['nombre'] === 'Laboratorio de Cómputo 1'))[0];
[, $j] = $alumno->get("edificios/{$edificioA['id']}/areas");
$areaA = $j['data'][0];
$categoriaComputo = array_values(array_filter($cat['categorias'], static fn ($x) => $x['nombre'] === 'Equipo de cómputo'))[0];
$prioridadAlta    = array_values(array_filter($cat['prioridades'], static fn ($x) => $x['nombre'] === 'Alta'))[0];
$prioridadMedia   = array_values(array_filter($cat['prioridades'], static fn ($x) => $x['nombre'] === 'Media'))[0];
$estados          = array_column($cat['estados'], null, 'clave');

$base = [
    'titulo'       => 'La computadora 12 no enciende',
    'edificio_id'  => $edificioB['id'],
    'area_id'      => $areaLab['id'],
    'categoria_id' => $categoriaComputo['id'],
    'prioridad_id' => $prioridadAlta['id'],
    'descripcion'  => 'Al presionar el botón de encendido no hace nada; el resto de los equipos funciona.',
];

[$c, $j] = $alumno->multipart('reportes', ['area_id' => $areaA['id']] + $base);
comprobar('Servidor rechaza un área que no pertenece al edificio (422)', $c === 422 && isset($j['errores']['area_id']), (string) $c);
[$c, $j] = $alumno->multipart('reportes', ['titulo' => ''] + $base);
comprobar('Validación de campos obligatorios (422)', $c === 422 && isset($j['errores']['titulo']), (string) $c);

[, $j] = $admin->get('reportes?ambito=todos');
$totalAntes = count($j['data'] ?? []);
[$c, $j] = $alumno->multipart('reportes', $base + ['evidencias[0]' => $archivo($png, 'image/png'), 'evidencias[1]' => $archivo($falso, 'image/png')]);
comprobar('Archivo con contenido falso (PHP disfrazado de PNG) rechazado (422)', $c === 422, (string) $c);
[$c, $j] = $alumno->multipart('reportes', $base + ['evidencias[0]' => $archivo($grande, 'application/pdf')]);
comprobar('Archivo de más de 5 MB rechazado (422)', $c === 422, (string) $c);
[, $j] = $admin->get('reportes?ambito=todos');
comprobar('Ningún reporte se guardó en los intentos fallidos (transacción)', count($j['data'] ?? []) === $totalAntes);

// =====================================================================
seccion('1. El reportante registra una falla con evidencia');
[$c, $j] = $alumno->multipart('reportes', $base + ['evidencias[0]' => $archivo($png, 'image/png', 'equipo12.png')]);
$reporte = $j['data'] ?? [];
$id      = (int) ($reporte['id'] ?? 0);
comprobar('Reporte creado (201)', $c === 201 && $id > 0, $j['mensaje'] ?? (string) $c);
comprobar('Folio único con formato REP-AAAA-NNNNN', (bool) preg_match('/^REP-\d{4}-\d{5}$/', $reporte['folio'] ?? ''), $reporte['folio'] ?? '');
comprobar('Estado inicial Pendiente', ($reporte['estado_clave'] ?? '') === 'pendiente');

[$c, $j] = $alumno->get("reportes/{$id}");
$det = $j['data'] ?? [];
comprobar('El reportante ve el detalle de su reporte', $c === 200);
comprobar('Evidencia registrada', count($det['evidencias'] ?? []) === 1);
comprobar('Historial inicial (— → Pendiente)', count($det['historial'] ?? []) === 1 && $det['historial'][0]['estado_anterior'] === null);
$evidenciaId = (int) ($det['evidencias'][0]['id'] ?? 0);
[$c, , $cuerpo, $cab] = $alumno->get("evidencias/{$evidenciaId}");
comprobar('El reportante descarga su evidencia', $c === 200 && ($cab['content-type'] ?? '') === 'image/png' && $cuerpo === file_get_contents($png));
comprobar('La evidencia no está en la carpeta pública', ! is_file(__DIR__ . '/../../public/uploads/' . basename($png)));

[$c, $j] = $alumno->get('reportes?ambito=propios');
comprobar('«Mis reportes» incluye el nuevo reporte', $c === 200 && in_array($id, array_column($j['data'], 'id'), true));
comprobar('«Mis reportes» solo contiene reportes propios', count(array_unique(array_column($j['data'], 'reportante_email'))) === 1);

// =====================================================================
seccion('Permisos entre perfiles');
[$c] = $alumno->get('reportes?ambito=todos');
comprobar('Reportante no puede listar todos los reportes (403)', $c === 403, (string) $c);
[$c] = $alumno->get('reportes/1');
comprobar('Reportante no ve reportes de otra persona (403)', $c === 403, (string) $c);
[$c] = $alumno->get('dashboard');
comprobar('Reportante no accede al dashboard (403)', $c === 403, (string) $c);
[$c] = $alumno->get('usuarios');
comprobar('Reportante no accede a usuarios (403)', $c === 403, (string) $c);
[$c] = $alumno->post("reportes/{$id}/estado", ['estado_id' => $estados['solucionado']['id']]);
comprobar('Reportante no puede cambiar estados (403)', $c === 403, (string) $c);
[$c] = $tecnico->get("reportes/{$id}");
comprobar('Técnico no ve un reporte que no tiene asignado (403)', $c === 403, (string) $c);
[$c] = $tecnico->get("evidencias/{$evidenciaId}");
comprobar('Técnico no descarga evidencias de reportes ajenos (403)', $c === 403, (string) $c);
[$c] = $tecnico->post('reportes', $base);
comprobar('Técnico no puede registrar reportes (403)', $c === 403, (string) $c);
[$c] = $tecnico->post("reportes/{$id}/asignar", ['tecnico_id' => 2]);
comprobar('Técnico no puede asignar (403)', $c === 403, (string) $c);
[$c] = $admin->post('reportes', $base);
comprobar('Administrador no registra reportes con su rol por defecto (403)', $c === 403, (string) $c);

// =====================================================================
seccion('2. El administrador busca y asigna el reporte');
[$c, $j] = $admin->get('reportes?ambito=todos&q=' . urlencode($reporte['folio']));
comprobar('Búsqueda por folio', $c === 200 && count($j['data']) === 1 && $j['data'][0]['id'] === $id);
[$c, $j] = $admin->get('reportes?ambito=todos&tecnico_id=sin&estado_id=' . $estados['pendiente']['id']);
comprobar('Filtro «sin asignar» + estado Pendiente lo incluye', in_array($id, array_column($j['data'], 'id'), true));
[$c, $j] = $admin->get('responsables');
$tecnicoId  = (int) array_values(array_filter($j['data'], static fn ($r) => $r['email'] === 'tecnico@demo.local'))[0]['id'];
$tecnico2Id = (int) array_values(array_filter($j['data'], static fn ($r) => $r['email'] === 'tecnico2@demo.local'))[0]['id'];
comprobar('Lista de responsables (personal de atención activo)', $c === 200 && $tecnicoId > 0 && count($j['data']) === 2);
[$c, $j] = $admin->post("reportes/{$id}/asignar", ['tecnico_id' => 4]);
comprobar('No se puede asignar a un reportante (422)', $c === 422, (string) $c);
[$c, $j] = $admin->post("reportes/{$id}/asignar", ['tecnico_id' => $tecnicoId, 'notas' => 'Revisar fuente de poder']);
comprobar('Asignación correcta', $c === 200 && ($j['data']['tecnico_id'] ?? 0) === $tecnicoId);
comprobar('Al asignar, el estado pasa a Asignado', ($j['data']['estado_clave'] ?? '') === 'asignado');
[$c] = $admin->post("reportes/{$id}/asignar", ['tecnico_id' => $tecnicoId]);
comprobar('Reasignar al mismo responsable: 409', $c === 409, (string) $c);

// =====================================================================
seccion('3. El técnico documenta la reparación');
[$c, $j] = $tecnico->get('reportes?ambito=asignados&abiertos=1');
comprobar('El técnico ve el reporte entre sus asignados', in_array($id, array_column($j['data'], 'id'), true));
[$c, $j] = $tecnico->get('reportes?ambito=asignados&prioridad_id=' . $prioridadAlta['id']);
comprobar('Filtro por prioridad en asignados', $c === 200 && array_unique(array_column($j['data'], 'prioridad')) === ['Alta']);
[$c, , $cuerpo] = $tecnico->get("evidencias/{$evidenciaId}");
comprobar('El técnico asignado consulta la evidencia', $c === 200 && $cuerpo === file_get_contents($png));
[$c] = $tecnico2->get("reportes/{$id}");
comprobar('Otro técnico sin asignación no ve el reporte (403)', $c === 403, (string) $c);

[$c, $j] = $tecnico->multipart("reportes/{$id}/seguimientos", [
    'accion' => 'Se revisó el equipo: la fuente de poder no entrega voltaje.',
    'minutos' => '20',
    'estado_id' => (string) $estados['en_proceso']['id'],
]);
comprobar('Seguimiento con cambio a En proceso', $c === 201 && ($j['data']['estado_clave'] ?? '') === 'en_proceso', (string) $c);
[$c, $j] = $tecnico->post("reportes/{$id}/estado", ['estado_id' => $estados['cancelado']['id']]);
comprobar('El técnico no puede usar estados reservados al administrador (403)', $c === 403, (string) $c);
[$c, $j] = $tecnico->post("reportes/{$id}/prioridad", ['prioridad_id' => $prioridadMedia['id']]);
comprobar('El técnico cambia la prioridad (permiso del rol)', $c === 200 && ($j['data']['prioridad'] ?? '') === 'Media');
[$c, $j] = $tecnico->multipart("reportes/{$id}/seguimientos", [
    'accion' => 'Se reemplazó la fuente de poder. El equipo enciende y funciona correctamente.',
    'minutos' => '35',
    'estado_id' => (string) $estados['solucionado']['id'],
    'evidencias[0]' => $archivo($pdf, 'application/pdf', 'orden_de_servicio.pdf'),
]);
comprobar('Reparación registrada con evidencia y estado Solucionado', $c === 201 && ($j['data']['estado_clave'] ?? '') === 'solucionado', $j['mensaje'] ?? (string) $c);
comprobar('Se registra la fecha de solución', ! empty($j['data']['fecha_solucion']));
[$c] = $tecnico->multipart("reportes/{$id}/seguimientos", ['accion' => 'Intento posterior al cierre']);
comprobar('Un reporte cerrado no admite más seguimientos del técnico (409)', $c === 409, (string) $c);
[$c, $j] = $tecnico->get('seguimientos/mios');
comprobar('Bitácora de seguimiento del técnico', $c === 200 && count(array_filter($j['data'], static fn ($s) => $s['reporte_id'] === $id)) >= 3);

// =====================================================================
seccion('4. El reportante consulta el estado Solucionado');
[$c, $j] = $alumno->get("reportes/{$id}");
$det = $j['data'] ?? [];
comprobar('Estado Solucionado visible para el reportante', ($det['reporte']['estado'] ?? '') === 'Solucionado');
$ruta = array_map(static fn ($h) => $h['estado_nuevo'], $det['historial'] ?? []);
comprobar('Historial completo Pendiente → Asignado → En proceso → Solucionado', $ruta === ['Pendiente', 'Asignado', 'En proceso', 'Solucionado'], implode(' → ', $ruta));
$ultimo = end($det['historial']);
comprobar('El historial guarda estado anterior, usuario y fecha', $ultimo['estado_anterior'] === 'En proceso' && $ultimo['usuario'] === 'Carlos Méndez Ruiz' && ! empty($ultimo['created_at']));
comprobar('El reportante ve las acciones realizadas', count($det['seguimientos']) >= 3);
comprobar('Evidencias del reporte y de la reparación', count($det['evidencias']) === 2);
comprobar('El reportante no tiene acciones de atención', $det['acciones']['cambiar_estado'] === false && $det['acciones']['asignar'] === false);
[$c, $j] = $alumno->multipart("reportes/{$id}/comentarios", ['comentario' => 'Gracias, ya funciona.', 'evidencias[0]' => $archivo($png, 'image/png', 'funcionando.png')]);
comprobar('El reportante agrega un comentario con evidencia', $c === 201, (string) $c);
[$c] = $alumno->multipart("reportes/{$id}/comentarios", ['comentario' => '']);
comprobar('Comentario vacío y sin archivos rechazado (422)', $c === 422, (string) $c);
[$c] = $docente->login('docente@demo.local', 'Usuario2026!');
[$c] = $docente->get("evidencias/{$evidenciaId}");
comprobar('Otro reportante no descarga la evidencia (403)', $c === 403, (string) $c);

// =====================================================================
seccion('Administrador: estado final, filtros e informes');
[$c, $j] = $admin->get('informes?estado_id=' . $estados['solucionado']['id']);
$estadosInforme = array_unique(array_column($j['data']['filas'] ?? [], 'estado'));
comprobar('Informe filtrado por estado solo contiene ese estado', $c === 200 && $estadosInforme === ['Solucionado']);
comprobar('El informe incluye el reporte solucionado', in_array($id, array_column($j['data']['filas'], 'id'), true));
$hoy = date('Y-m-d');
[$c, $j] = $admin->get("informes?desde={$hoy}&hasta={$hoy}&categoria_id={$categoriaComputo['id']}");
comprobar('Informe por rango de fechas y categoría', $c === 200 && count($j['data']['filas']) === 1 && $j['data']['filas'][0]['id'] === $id);
[$c, $j] = $admin->get('informes?edificio_id=' . $edificioB['id']);
comprobar('Informe por edificio', array_unique(array_column($j['data']['filas'], 'edificio')) === ['Edificio B - Laboratorios']);
comprobar('Resumen por estado del informe', array_sum(array_column($j['data']['por_estado'], 'total')) === count($j['data']['filas']));
[$c, $j] = $admin->get('dashboard');
comprobar('Dashboard con conteos', $c === 200 && $j['data']['totales']['total'] === $totalAntes + 1);
[$c] = $tecnico->get('informes');
comprobar('El técnico no genera informes (403)', $c === 403, (string) $c);
[$c, $j] = $admin->post("reportes/{$id}/estado", ['estado_id' => $estados['en_proceso']['id'], 'comentario' => 'Reabierto para prueba']);
comprobar('El administrador puede reabrir un reporte cerrado', $c === 200 && $j['data']['fecha_solucion'] === null);
[$c, $j] = $admin->post("reportes/{$id}/estado", ['estado_id' => $estados['solucionado']['id'], 'comentario' => 'Cerrado de nuevo']);
comprobar('… y volver a cerrarlo', $c === 200);
[$c, $j] = $admin->post("reportes/{$id}/estado", ['estado_id' => $estados['solucionado']['id']]);
comprobar('Mismo estado: 409', $c === 409, (string) $c);

// =====================================================================
seccion('CRUD de catálogos y protección de registros vinculados');
[$c, $j] = $admin->post('catalogos/categorias', ['nombre' => 'Seguridad', 'descripcion' => 'Cerraduras y cámaras']);
$nuevaCat = (int) ($j['data']['id'] ?? 0);
comprobar('Crear categoría', $c === 201 && $nuevaCat > 0, (string) $c);
[$c] = $admin->post('catalogos/categorias', ['nombre' => 'Seguridad']);
comprobar('Nombre duplicado rechazado (422)', $c === 422, (string) $c);
[$c, $j] = $admin->put("catalogos/categorias/{$nuevaCat}", ['nombre' => 'Seguridad y accesos', 'descripcion' => 'Cerraduras', 'activo' => true]);
comprobar('Editar categoría', $c === 200 && $j['data']['nombre'] === 'Seguridad y accesos');
[$c, $j] = $admin->get('catalogos/categorias');
$jardineria = array_values(array_filter($j['data'], static fn ($x) => $x['nombre'] === 'Jardinería'))[0];
comprobar('«Jardinería» no tiene reportes vinculados', $jardineria['vinculados'] === 0);
[$c, $j] = $admin->delete("catalogos/categorias/{$jardineria['id']}");
comprobar('Eliminar categoría sin reportes («Jardinería»)', $c === 200, $j['mensaje'] ?? (string) $c);
[$c, $j] = $admin->delete("catalogos/categorias/{$categoriaComputo['id']}");
comprobar('No se elimina una categoría con reportes (409)', $c === 409 && str_contains($j['mensaje'] ?? '', 'Desactívelo'), $j['mensaje'] ?? '');
[$c, $j] = $admin->put("catalogos/categorias/{$nuevaCat}", ['nombre' => 'Seguridad y accesos', 'activo' => false]);
comprobar('Desactivar categoría', $c === 200 && $j['data']['activo'] === 0);
[, $j] = $alumno->get('catalogos');
comprobar('Una categoría inactiva no aparece en el formulario', ! in_array($nuevaCat, array_column($j['data']['categorias'], 'id'), true));
[$c] = $alumno->multipart('reportes', ['categoria_id' => $nuevaCat] + $base);
comprobar('Servidor rechaza una categoría inactiva (422)', $c === 422, (string) $c);
[$c] = $admin->delete("catalogos/categorias/{$nuevaCat}");
comprobar('Eliminar categoría creada sin uso', $c === 200, (string) $c);

[$c, $j] = $admin->post('catalogos/areas', ['edificio_id' => $edificioB['id'], 'nombre' => 'Bodega de equipo']);
comprobar('Crear área en un edificio', $c === 201, (string) $c);
[$c] = $admin->post('catalogos/areas', ['edificio_id' => $edificioB['id'], 'nombre' => 'Bodega de equipo']);
comprobar('Área duplicada en el mismo edificio rechazada (422)', $c === 422, (string) $c);
[$c, $j] = $admin->delete("catalogos/edificios/{$edificioB['id']}");
comprobar('No se elimina un edificio con áreas y reportes (409)', $c === 409, $j['mensaje'] ?? '');
[$c, $j] = $admin->delete('catalogos/estados/' . $estados['pendiente']['id']);
comprobar('No se elimina un estado del sistema (409)', $c === 409, (string) $c);
[$c, $j] = $admin->post('catalogos/prioridades', ['nombre' => 'Crítica', 'nivel' => 5, 'color' => 'morado']);
comprobar('Color no válido rechazado (422)', $c === 422, (string) $c);
[$c] = $tecnico->post('catalogos/categorias', ['nombre' => 'X']);
comprobar('El técnico no administra catálogos (403)', $c === 403, (string) $c);

// =====================================================================
seccion('Usuarios: alta, desactivación y efecto inmediato');
[$c, $j] = $admin->post('usuarios', ['nombre' => 'Pedro', 'apellidos' => 'Prueba', 'email' => 'pedro.prueba@demo.local', 'password' => 'Pedro2026!', 'rol_id' => 3, 'tipo' => 'alumno']);
$pedro = (int) ($j['data']['id'] ?? 0);
comprobar('Crear usuario', $c === 201 && $pedro > 0, (string) $c);
[, $j] = db_hash_check($API);
[$c] = $admin->post('usuarios', ['nombre' => 'Otro', 'apellidos' => 'Igual', 'email' => 'pedro.prueba@demo.local', 'password' => 'Pedro2026!', 'rol_id' => 3, 'tipo' => 'alumno']);
comprobar('Correo duplicado rechazado (422)', $c === 422, (string) $c);
[$c, $j] = $admin->patch("usuarios/{$tecnico2Id}/estado", ['activo' => false]);
comprobar('Desactivar la cuenta de un técnico', $c === 200 && $j['data']['activo'] === 0);
[$c] = $tecnico2->get('reportes?ambito=asignados');
comprobar('La sesión abierta de la cuenta desactivada deja de funcionar (401)', $c === 401, (string) $c);
[$c] = $tecnico2->login('tecnico2@demo.local', 'Tecnico2026!');
comprobar('Una cuenta desactivada no inicia sesión (403)', $c === 403, (string) $c);
[$c, $j] = $admin->get('responsables');
comprobar('El técnico desactivado no aparece como responsable', ! in_array($tecnico2Id, array_column($j['data'], 'id'), true));
[$c] = $admin->patch("usuarios/{$tecnico2Id}/estado", ['activo' => true]);
comprobar('Reactivar la cuenta', $c === 200, (string) $c);
[$c] = $admin->patch('usuarios/1/estado', ['activo' => false]);
comprobar('El administrador no puede desactivarse a sí mismo (409)', $c === 409, (string) $c);

// =====================================================================
seccion('Roles y permisos: cambios aplicados en la siguiente solicitud');
[$c, $j] = $admin->get('roles');
$rolAtencion = array_values(array_filter($j['data']['roles'], static fn ($r) => $r['clave'] === 'atencion'))[0];
$permisos    = array_column($j['data']['permisos'], 'id', 'clave');
$sinPrioridad = array_values(array_diff($rolAtencion['permisos'], [$permisos['reportes.cambiar_prioridad']]));
[$c] = $admin->put("roles/{$rolAtencion['id']}", ['clave' => 'atencion', 'nombre' => $rolAtencion['nombre'], 'perfil' => 'atencion', 'permisos' => $sinPrioridad]);
comprobar('Quitar el permiso «cambiar prioridad» al personal de atención', $c === 200, (string) $c);
[, $j] = $tecnico->get('reportes?ambito=asignados&abiertos=1');
$abierto = (int) ($j['data'][0]['id'] ?? 0);
[$c] = $tecnico->post("reportes/{$abierto}/prioridad", ['prioridad_id' => $prioridadAlta['id']]);
comprobar('El técnico ya no puede cambiar prioridades (403)', $c === 403, (string) $c);
[$c] = $admin->put("roles/{$rolAtencion['id']}", ['clave' => 'atencion', 'nombre' => $rolAtencion['nombre'], 'perfil' => 'atencion', 'permisos' => $rolAtencion['permisos']]);
comprobar('Restaurar permisos', $c === 200, (string) $c);
[$c] = $admin->put("roles/{$rolAtencion['id']}", ['clave' => 'otra', 'nombre' => 'X', 'perfil' => 'admin', 'permisos' => []]);
comprobar('Un rol del sistema no cambia de clave ni perfil (409)', $c === 409, (string) $c);
[$c, $j] = $admin->post('roles', ['clave' => 'consulta', 'nombre' => 'Consulta', 'perfil' => 'admin', 'permisos' => [$permisos['dashboard.ver']]]);
$rolNuevo = (int) ($j['data']['id'] ?? 0);
comprobar('Crear rol personalizado', $c === 201, (string) $c);
[$c] = $admin->delete("roles/{$rolNuevo}");
comprobar('Eliminar rol sin usuarios', $c === 200, (string) $c);

// =====================================================================
seccion('Cierre de sesión');
[$c] = $alumno->post('auth/logout');
[$c2] = $alumno->get('auth/me');
comprobar('Tras cerrar sesión la API responde 401', $c === 200 && $c2 === 401, "{$c}/{$c2}");

// ---------------------------------------------------------------------
foreach (glob($tmp . DIRECTORY_SEPARATOR . '*') ?: [] as $f) {
    @unlink($f);
}
@rmdir($tmp);

$total = $aprobadas + count($fallidas);
echo "\n" . str_repeat('=', 60) . "\nResultado: {$aprobadas}/{$total} comprobaciones aprobadas\n";
if ($fallidas !== []) {
    echo "Fallidas:\n - " . implode("\n - ", $fallidas) . "\n";
    exit(1);
}
exit(0);

/**
 * Comprueba en la base de datos que las contraseñas se guardan con hash (no en texto plano).
 */
function db_hash_check(string $api): array
{
    $env = [];
    foreach (file(__DIR__ . '/../../.env', FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $linea) {
        if (! str_starts_with(ltrim($linea), '#') && str_contains($linea, '=')) {
            [$k, $v] = array_map('trim', explode('=', $linea, 2));
            $env[$k] = $v;
        }
    }
    $q   = static fn ($k, $d) => trim((string) ($env[$k] ?? $d), " '\"");
    try {
        $db = new mysqli($q('database.default.hostname', '127.0.0.1'), $q('database.default.username', 'root'), $q('database.default.password', ''), $q('database.default.database', 'reportes_institucionales'), (int) $q('database.default.port', '3306'));
        $fila = $db->query("SELECT password_hash FROM usuarios WHERE email = 'pedro.prueba@demo.local'")->fetch_assoc();
        comprobar('La contraseña se guarda con hash (password_hash)', isset($fila['password_hash']) && $fila['password_hash'] !== 'Pedro2026!' && password_verify('Pedro2026!', $fila['password_hash']));
    } catch (Throwable $e) {
        comprobar('La contraseña se guarda con hash (password_hash)', false, $e->getMessage());
    }

    return [0, null];
}
