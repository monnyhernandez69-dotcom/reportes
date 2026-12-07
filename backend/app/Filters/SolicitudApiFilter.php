<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Protección CSRF para una API con cookie de sesión: toda solicitud que
 * modifica datos debe incluir la cabecera "X-Requested-With: XMLHttpRequest".
 * Un formulario de otro sitio no puede enviar cabeceras personalizadas sin
 * pasar por CORS, y la cookie de sesión es SameSite=Lax.
 */
class SolicitudApiFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $metodo = strtoupper($request->getMethod());

        if (in_array($metodo, ['GET', 'HEAD', 'OPTIONS'], true)) {
            return null;
        }

        if ($request->getHeaderLine('X-Requested-With') !== 'XMLHttpRequest') {
            return service('response')
                ->setStatusCode(400)
                ->setJSON(['ok' => false, 'mensaje' => 'Solicitud no válida: falta la cabecera X-Requested-With.']);
        }

        return null;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        // Las respuestas de la API no deben almacenarse en caché.
        $response->setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        $response->setHeader('X-Content-Type-Options', 'nosniff');

        return $response;
    }
}
