<?php

namespace App\Controllers\Api;

use App\Models\ReporteModel;
use CodeIgniter\Database\BaseBuilder;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Estadísticas del administrador (dashboard) e informes filtrados para exportar.
 */
class Dashboard extends ApiController
{
    public function index(): ResponseInterface
    {
        $db = db_connect();

        $totales = $db->query(
            "SELECT COUNT(*) AS total,
                    SUM(s.es_final = 0) AS abiertos,
                    SUM(s.clave = 'solucionado') AS solucionados,
                    SUM(s.clave = 'pendiente') AS pendientes,
                    SUM(r.created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)) AS ultimos_30,
                    ROUND(AVG(CASE WHEN s.clave = 'solucionado' THEN TIMESTAMPDIFF(MINUTE, r.created_at, r.fecha_solucion) END) / 60, 1) AS horas_promedio
               FROM reportes r JOIN estados s ON s.id = r.estado_id"
        )->getRowArray();

        $sinAsignar = $db->query(
            'SELECT COUNT(*) AS n FROM reportes r JOIN estados s ON s.id = r.estado_id
              WHERE s.es_final = 0 AND NOT EXISTS (SELECT 1 FROM asignaciones a WHERE a.reporte_id = r.id AND a.activa = 1)'
        )->getRowArray();

        $mensual = $db->query(
            "SELECT DATE_FORMAT(r.created_at, '%Y-%m') AS mes, COUNT(*) AS registrados,
                    SUM(s.clave = 'solucionado') AS solucionados
               FROM reportes r JOIN estados s ON s.id = r.estado_id
              WHERE r.created_at >= DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 5 MONTH)
              GROUP BY mes ORDER BY mes"
        )->getResultArray();

        $porTecnico = $db->query(
            "SELECT CONCAT(u.nombre, ' ', u.apellidos) AS nombre,
                    SUM(s.es_final = 0) AS abiertos, SUM(s.clave = 'solucionado') AS solucionados
               FROM asignaciones a
               JOIN usuarios u ON u.id = a.tecnico_id
               JOIN reportes r ON r.id = a.reporte_id
               JOIN estados s ON s.id = r.estado_id
              WHERE a.activa = 1
              GROUP BY u.id, u.nombre, u.apellidos ORDER BY abiertos DESC, nombre"
        )->getResultArray();

        return $this->ok([
            'totales' => [
                'total'          => (int) $totales['total'],
                'abiertos'       => (int) $totales['abiertos'],
                'solucionados'   => (int) $totales['solucionados'],
                'pendientes'     => (int) $totales['pendientes'],
                'sin_asignar'    => (int) $sinAsignar['n'],
                'ultimos_30'     => (int) $totales['ultimos_30'],
                'horas_promedio' => $totales['horas_promedio'] !== null ? (float) $totales['horas_promedio'] : null,
            ],
            'por_estado'    => $this->agrupado('estados', 'estado_id', 'orden', true),
            'por_prioridad' => $this->agrupado('prioridades', 'prioridad_id', 'nivel', true),
            'por_categoria' => $this->agrupado('categorias', 'categoria_id', 'total DESC'),
            'por_edificio'  => $this->agrupado('edificios', 'edificio_id', 'total DESC'),
            'mensual'       => $mensual,
            'por_tecnico'   => $porTecnico,
        ]);
    }

    /**
     * GET /api/informes?filtros... Filas para exportar y resúmenes del mismo conjunto filtrado.
     */
    public function informes(): ResponseInterface
    {
        $filtros = array_intersect_key(
            (array) $this->request->getGet(),
            array_flip(['estado_id', 'prioridad_id', 'categoria_id', 'edificio_id', 'area_id', 'tecnico_id', 'desde', 'hasta', 'q', 'usuario_id'])
        );

        $filas = model(ReporteModel::class)->consultar($filtros, ReporteModel::AMBITO_TODOS, $this->auth()->id());

        $agrupar = static function (array $filas, string $campo): array {
            $conteo = [];
            foreach ($filas as $f) {
                $conteo[$f[$campo]] = ($conteo[$f[$campo]] ?? 0) + 1;
            }
            arsort($conteo);

            return array_map(static fn ($k, $v) => ['nombre' => $k, 'total' => $v], array_keys($conteo), $conteo);
        };

        return $this->ok([
            'filas'         => $filas,
            'por_estado'    => $agrupar($filas, 'estado'),
            'por_categoria' => $agrupar($filas, 'categoria'),
            'generado'      => date('Y-m-d H:i:s'),
        ]);
    }

    /**
     * Conteo de reportes agrupado por un catálogo (incluye los que tienen cero).
     */
    private function agrupado(string $tabla, string $columna, string $orden, bool $conColor = false): array
    {
        /** @var BaseBuilder $b */
        $b = db_connect()->table($tabla . ' c')
            ->select('c.id, c.nombre, COUNT(r.id) AS total' . ($conColor ? ', c.color' : ''))
            ->join('reportes r', "r.{$columna} = c.id", 'left')
            ->groupBy($conColor ? ['c.id', 'c.nombre', 'c.color'] : ['c.id', 'c.nombre']);

        foreach (explode(',', $orden) as $o) {
            [$campo, $dir] = array_pad(explode(' ', trim($o)), 2, 'ASC');
            $b->orderBy($campo === 'total' ? 'total' : 'c.' . $campo, $dir);
        }

        return array_map(static function ($f) {
            $f['total'] = (int) $f['total'];

            return $f;
        }, $b->get()->getResultArray());
    }
}
