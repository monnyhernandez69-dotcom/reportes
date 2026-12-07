<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Verifica que el usuario autenticado tenga al menos uno de los permisos
 * indicados en la ruta. Uso: 'permiso:reportes.asignar,reportes.ver_todos'.
 * Debe ejecutarse después del filtro "auth".
 */
class PermisoFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $auth = service('autorizacion');

        if ($auth->id() === null) {
            return service('response')
                ->setStatusCode(401)
                ->setJSON(['ok' => false, 'mensaje' => 'Debe iniciar sesión.']);
        }

        if (! empty($arguments) && ! $auth->puede(...$arguments)) {
            return service('response')
                ->setStatusCode(403)
                ->setJSON(['ok' => false, 'mensaje' => 'No tiene permiso para realizar esta acción.']);
        }

        return null;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        return null;
    }
}
