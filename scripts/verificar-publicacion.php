<?php

/**
 * Verificación del sistema publicado (Railway u otro servidor HTTPS).
 *
 *   php scripts/verificar-publicacion.php https://dominio
 *       API y MySQL, login de los tres perfiles, cookie segura, alta de un reporte
 *       con evidencia, consulta del reporte y descarga protegida de la evidencia.
 *   php scripts/verificar-publicacion.php https://dominio <id_reporte>
 *       Vuelve a consultar un reporte y su evidencia (por ejemplo, tras reiniciar
 *       el servicio, para comprobar el almacenamiento persistente).
 *
 * Usa las cuentas de demostración. Solo crea un reporte de prueba.
 */
if ($argc < 2) {
    fwrite(STDERR, "Uso: php verificar-publicacion.php https://dominio [id_reporte]\n");
    exit(2);
}

$base   = rtrim($argv[1], '/');
$api    = $base . '/api/';
$soloId = isset($argv[2]) ? (int) $argv[2] : null;
$fallas = 0;

function comprobar(string $nombre, bool $ok, string $detalle = ''): void
{
    global $fallas;
    echo ($ok ? '  [OK]    ' : '  [FALLA] ') . $nombre . ($detalle !== '' ? " ($detalle)" : '') . PHP_EOL;
    $fallas += $ok ? 0 : 1;
}

/** @return array{0:int,1:mixed,2:string,3:array<string,string>} */
function pedir(string $url, string $metodo = 'GET', ?array $cuerpo = null, ?string $cookies = null, bool $multipart = false): array
{
    $ch = curl_init($url);
    $cab = ['Accept: application/json', 'X-Requested-With: XMLHttpRequest'];
    $resp = [];
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST  => $metodo,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 60,
        CURLOPT_HEADERFUNCTION => static function ($c, $l) use (&$resp) {
            $p = explode(':', $l, 2);
            if (count($p) === 2) {
                $resp[strtolower(trim($p[0]))][] = trim($p[1]);
            }

            return strlen($l);
        },
    ]);
    if ($cookies !== null) {
        curl_setopt($ch, CURLOPT_COOKIEJAR, $cookies);
        curl_setopt($ch, CURLOPT_COOKIEFILE, $cookies);
    }
    if ($cuerpo !== null) {
        if (! $multipart) {
            $cab[] = 'Content-Type: application/json';
        }
        curl_setopt($ch, CURLOPT_POSTFIELDS, $multipart ? $cuerpo : json_encode($cuerpo));
    }
    curl_setopt($ch, CURLOPT_HTTPHEADER, $cab);
    $texto = (string) curl_exec($ch);

    return [(int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE), json_decode($texto, true), $texto, $resp];
}

function sesion(string $api, string $email, string $clave): array
{
    $jar = tempnam(sys_get_temp_dir(), 'rep');
    $r   = pedir($api . 'auth/login', 'POST', ['email' => $email, 'password' => $clave], $jar);

    return [$jar, $r];
}

echo "Verificando $base\n";

// 1. Angular y API
[$c, , $html] = pedir($base . '/');
comprobar('La página principal carga Angular', $c === 200 && str_contains($html, '<app-root'), (string) $c);
[$c, , $html] = pedir($base . '/login');
comprobar('Recargar /login devuelve la aplicación', $c === 200 && str_contains($html, '<app-root'), (string) $c);
[$c, $j] = pedir($api . 'salud');
comprobar('La API responde y consulta MySQL', $c === 200 && ($j['data']['base_datos'] ?? '') === 'ok', (string) $c);
[$c] = pedir($api . 'auth/me');
comprobar('Sin sesión la API responde 401', $c === 401, (string) $c);

// 2. Sesiones
[$alumno, [$c, $j, , $cab]] = sesion($api, 'alumno@demo.local', 'Usuario2026!');
comprobar('Login del reportante', $c === 200 && ($j['data']['perfil'] ?? '') === 'reportante', (string) $c);
$cookie = implode(' | ', $cab['set-cookie'] ?? []);
comprobar('Cookie de sesión Secure y HttpOnly', stripos($cookie, 'secure') !== false && stripos($cookie, 'httponly') !== false);
[, [$c, $j]] = sesion($api, 'admin@demo.local', 'Admin2026!');
comprobar('Login del administrador', $c === 200 && ($j['data']['perfil'] ?? '') === 'admin', (string) $c);
[, [$c, $j]] = sesion($api, 'tecnico@demo.local', 'Tecnico2026!');
comprobar('Login del personal de atención', $c === 200 && ($j['data']['perfil'] ?? '') === 'atencion', (string) $c);
[$c, $j] = pedir($api . 'auth/me', 'GET', null, $alumno);
comprobar('La sesión se mantiene entre solicitudes', $c === 200, (string) $c);

$png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==');

// 3. Alta del reporte con evidencia
if ($soloId === null) {
    [$c, $j] = pedir($api . 'catalogos', 'GET', null, $alumno);
    $cat = $j['data'] ?? [];
    comprobar('Catálogos desde MySQL', $c === 200 && count($cat['edificios'] ?? []) > 0);
    $edificio = $cat['edificios'][0];
    [, $j] = pedir($api . "edificios/{$edificio['id']}/areas", 'GET', null, $alumno);
    $area = $j['data'][0];

    $archivo = tempnam(sys_get_temp_dir(), 'ev') . '.png';
    file_put_contents($archivo, $png);
    [$c, $j] = pedir($api . 'reportes', 'POST', [
        'titulo'         => 'Prueba de publicación: lámpara fundida',
        'edificio_id'    => $edificio['id'],
        'area_id'        => $area['id'],
        'categoria_id'   => $cat['categorias'][0]['id'],
        'prioridad_id'   => $cat['prioridades'][0]['id'],
        'descripcion'    => 'Reporte creado por la verificación automática del despliegue.',
        'evidencias[]'   => new CURLFile($archivo, 'image/png', 'evidencia-prueba.png'),
    ], $alumno, true);
    $soloId = (int) ($j['data']['id'] ?? 0);
    comprobar('Registrar un reporte con evidencia (HTTPS + FormData)', $c === 201 && $soloId > 0, $c . ' ' . ($j['data']['folio'] ?? ($j['mensaje'] ?? '')));

    [$c, $j] = pedir($api . 'reportes?ambito=propios', 'GET', null, $alumno);
    $ids = array_column($j['data'] ?? [], 'id');
    comprobar('El reporte aparece en «Mis reportes»', $c === 200 && in_array($soloId, $ids, true));
}

// 4. Volver a consultar el reporte y su evidencia
[$c, $j] = pedir($api . "reportes/$soloId", 'GET', null, $alumno);
$ev = $j['data']['evidencias'][0] ?? null;
comprobar("Consultar el reporte $soloId", $c === 200 && ($j['data']['reporte']['id'] ?? 0) === $soloId, ($j['data']['reporte']['folio'] ?? '') . ' · ' . ($j['data']['reporte']['estado'] ?? ''));
comprobar('El reporte conserva su evidencia', $ev !== null);
if ($ev !== null) {
    [$c, , $bytes] = pedir($api . "evidencias/{$ev['id']}", 'GET', null, $alumno);
    comprobar('La evidencia se descarga íntegra', $c === 200 && $bytes === $png, "$c, " . strlen($bytes) . ' bytes');
    [$c] = pedir($api . "evidencias/{$ev['id']}");
    comprobar('Sin sesión la evidencia está protegida (401)', $c === 401, (string) $c);
}

echo PHP_EOL . ($fallas === 0 ? "Todo correcto. Reporte de prueba: $soloId" : "$fallas comprobación(es) fallaron.") . PHP_EOL;
exit($fallas === 0 ? 0 : 1);
