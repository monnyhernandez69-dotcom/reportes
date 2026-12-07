<?php

namespace App\Controllers\Api;

use App\Models\ReporteModel;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Descarga controlada de evidencias: los archivos están en writable/ (fuera de
 * la carpeta pública) y solo se entregan si el usuario puede ver el reporte.
 */
class Evidencias extends ApiController
{
    public function show(int $id): ResponseInterface
    {
        $evidencia = db_connect()->table('evidencias')->where('id', $id)->get()->getRowArray();
        if ($evidencia === null) {
            return $this->error('La evidencia no existe.', 404);
        }

        $reporte = model(ReporteModel::class)->detalle((int) $evidencia['reporte_id']);
        if ($reporte === null || ! service('gestorReportes')->puedeVer($reporte, $this->auth())) {
            return $this->error('No tiene acceso a esta evidencia.', 403);
        }

        $ruta = service('evidencias')->rutaAbsoluta($evidencia['archivo']);
        if ($ruta === null || ! is_file($ruta)) {
            return $this->error('El archivo de la evidencia no se encuentra en el servidor.', 404);
        }

        $modo   = $this->request->getGet('descargar') ? 'attachment' : 'inline';
        $nombre = str_replace(['"', "\r", "\n"], '', $evidencia['nombre_original']);

        return $this->response
            ->setHeader('Content-Type', $evidencia['mime'])
            ->setHeader('Content-Length', (string) filesize($ruta))
            ->setHeader('Content-Disposition', sprintf('%s; filename="%s"; filename*=UTF-8\'\'%s', $modo, $nombre, rawurlencode($nombre)))
            ->setHeader('X-Content-Type-Options', 'nosniff')
            ->setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox")
            ->setHeader('Cache-Control', 'private, no-store')
            ->setBody((string) file_get_contents($ruta));
    }
}
