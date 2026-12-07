<?php

namespace App\Controllers\Api;

use CodeIgniter\HTTP\ResponseInterface;
use Throwable;

/**
 * GET api/salud: comprobación pública del servicio (healthcheck de Railway).
 * Verifica que PHP responde y que MySQL acepta consultas, sin exponer datos.
 */
class Salud extends ApiController
{
    public function index(): ResponseInterface
    {
        try {
            $db = db_connect();
            $db->query('SELECT 1');
            $instalada = $db->tableExists('reportes');
        } catch (Throwable $e) {
            log_message('error', 'Healthcheck: ' . $e->getMessage());

            return $this->error('La base de datos no está disponible.', 503);
        }

        return $this->ok(['api' => 'ok', 'base_datos' => $instalada ? 'ok' : 'sin instalar']);
    }
}
