<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Exige una sesión válida. En cada solicitud vuelve a leer el usuario y sus
 * permisos desde la base de datos (cuenta activa, rol vigente).
 */
class AuthFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $usuarioId = session('usuario_id');

        if (! $usuarioId || ! service('autorizacion')->cargar((int) $usuarioId)) {
            if ($usuarioId) {
                // Cuenta desactivada o eliminada: se cierra la sesión.
                session()->remove('usuario_id');
            }

            return service('response')
                ->setStatusCode(401)
                ->setJSON(['ok' => false, 'mensaje' => 'Su sesión no es válida o expiró. Inicie sesión nuevamente.']);
        }

        return null;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        return null;
    }
}
