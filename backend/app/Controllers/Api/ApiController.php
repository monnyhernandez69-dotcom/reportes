<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Exceptions\ReglaNegocioException;
use App\Libraries\Autorizacion;
use CodeIgniter\HTTP\ResponseInterface;
use Throwable;

/**
 * Base de los controladores de la API REST (JSON).
 *
 * Formato de respuesta:
 *   éxito: { ok: true, data: ..., mensaje?: string }
 *   error: { ok: false, mensaje: string, errores?: { campo: mensaje } }
 */
abstract class ApiController extends BaseController
{
    protected function auth(): Autorizacion
    {
        return service('autorizacion');
    }

    protected function ok(mixed $data = null, ?string $mensaje = null, int $codigo = 200): ResponseInterface
    {
        $cuerpo = ['ok' => true, 'data' => $data];
        if ($mensaje !== null) {
            $cuerpo['mensaje'] = $mensaje;
        }

        return $this->response->setStatusCode($codigo)->setJSON($cuerpo);
    }

    /**
     * @param array<string, string> $errores
     */
    protected function error(string $mensaje, int $codigo = 400, array $errores = []): ResponseInterface
    {
        $cuerpo = ['ok' => false, 'mensaje' => $mensaje];
        if ($errores !== []) {
            $cuerpo['errores'] = $errores;
        }

        return $this->response->setStatusCode($codigo)->setJSON($cuerpo);
    }

    /**
     * Datos de entrada: JSON o multipart/form-data.
     *
     * @return array<string, mixed>
     */
    protected function entrada(): array
    {
        if (str_contains($this->request->getHeaderLine('Content-Type'), 'application/json')) {
            try {
                return (array) ($this->request->getJSON(true) ?? []);
            } catch (Throwable) {
                return [];
            }
        }

        return (array) $this->request->getPost();
    }

    /**
     * Valida con las reglas de CodeIgniter. Devuelve null si es válido o la respuesta 422.
     *
     * @param array<string, mixed>        $datos
     * @param array<string, string|array> $reglas
     */
    protected function validarDatos(array $datos, array $reglas, array $mensajes = []): ?ResponseInterface
    {
        $validacion = service('validation', null, false);
        $validacion->setRules($reglas, $mensajes);

        if (! $validacion->run($datos)) {
            return $this->error('Revise los datos capturados.', 422, $validacion->getErrors());
        }

        return null;
    }

    /**
     * Convierte las excepciones de negocio en respuestas JSON.
     */
    protected function manejar(callable $fn): ResponseInterface
    {
        try {
            return $fn();
        } catch (ReglaNegocioException $e) {
            return $this->error($e->getMessage(), $e->codigoHttp(), $e->errores());
        } catch (\CodeIgniter\Database\Exceptions\DatabaseException $e) {
            log_message('error', '[API] ' . $e->getMessage());

            // 1451: fila referenciada por una clave foránea
            if (str_contains($e->getMessage(), 'foreign key constraint')) {
                return $this->error('El registro está vinculado con otros datos y no puede modificarse ni eliminarse.', 409);
            }

            return $this->error('Ocurrió un error al guardar en la base de datos.', 500);
        }
    }

    protected function entero(mixed $valor): ?int
    {
        return $valor !== null && $valor !== '' && ctype_digit((string) $valor) ? (int) $valor : null;
    }
}
