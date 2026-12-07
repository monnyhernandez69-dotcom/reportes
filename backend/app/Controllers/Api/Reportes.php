<?php

namespace App\Controllers\Api;

use App\Models\ReporteModel;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Reportes de fallas: alta, listados por perfil, detalle, comentarios,
 * asignación, seguimiento y cambios de estado o prioridad.
 *
 * Cada acción comprueba los permisos del rol y, además, el acceso al reporte
 * concreto (dueño, responsable asignado o administrador).
 */
class Reportes extends ApiController
{
    private const FILTROS = ['estado_id', 'prioridad_id', 'categoria_id', 'edificio_id', 'area_id', 'tecnico_id', 'desde', 'hasta', 'q', 'abiertos'];

    /**
     * GET /api/reportes?ambito=propios|asignados|todos&filtros...
     */
    public function index(): ResponseInterface
    {
        $ambito = $this->ambitoSolicitado();
        if ($ambito === null) {
            return $this->error('No tiene permiso para consultar ese listado.', 403);
        }

        $filtros = array_intersect_key((array) $this->request->getGet(), array_flip(self::FILTROS));
        $filas   = model(ReporteModel::class)->consultar($filtros, $ambito, $this->auth()->id());

        return $this->ok($filas);
    }

    /**
     * GET /api/reportes/resumen?ambito=... Conteo por estado para la pantalla de inicio.
     */
    public function resumen(): ResponseInterface
    {
        $ambito = $this->ambitoSolicitado();
        if ($ambito === null) {
            return $this->error('No tiene permiso para consultar ese resumen.', 403);
        }

        $reportes = model(ReporteModel::class)->consultar([], $ambito, $this->auth()->id());
        $conteo   = array_count_values(array_map('intval', array_column($reportes, 'estado_id')));

        $estados = db_connect()->table('estados')
            ->select('id, clave, nombre, color, es_final')
            ->where('activo', 1)->orderBy('orden')
            ->get()->getResultArray();

        foreach ($estados as &$e) {
            $e['total'] = $conteo[(int) $e['id']] ?? 0;
        }
        unset($e);

        return $this->ok([
            'total'      => count($reportes),
            'por_estado' => $estados,
            'recientes'  => array_slice($reportes, 0, 5),
        ]);
    }

    /**
     * POST /api/reportes (multipart/form-data con evidencias[] opcionales)
     */
    public function create(): ResponseInterface
    {
        $datos = $this->entrada();

        if ($r = $this->validarDatos($datos, [
            'titulo'       => 'required|min_length[5]|max_length[150]',
            'edificio_id'  => 'required|is_natural_no_zero',
            'area_id'      => 'required|is_natural_no_zero',
            'categoria_id' => 'required|is_natural_no_zero',
            'prioridad_id' => 'required|is_natural_no_zero',
            'descripcion'  => 'required|min_length[10]|max_length[5000]',
        ], [
            'titulo'       => ['required' => 'Escriba un título.', 'min_length' => 'El título debe tener al menos 5 caracteres.'],
            'edificio_id'  => ['required' => 'Seleccione el edificio.'],
            'area_id'      => ['required' => 'Seleccione el área.'],
            'categoria_id' => ['required' => 'Seleccione la categoría.'],
            'prioridad_id' => ['required' => 'Seleccione la prioridad.'],
            'descripcion'  => ['required' => 'Describa la falla.', 'min_length' => 'La descripción debe tener al menos 10 caracteres.'],
        ])) {
            return $r;
        }

        return $this->manejar(function () use ($datos): ResponseInterface {
            $id      = service('gestorReportes')->crear($datos, service('evidencias')->desdeSolicitud(), $this->auth()->id());
            $reporte = model(ReporteModel::class)->detalle($id);

            return $this->ok($reporte, 'Reporte registrado con el folio ' . $reporte['folio'] . '.', 201);
        });
    }

    /**
     * GET /api/reportes/{id} con historial, comentarios, seguimientos, evidencias y asignaciones.
     */
    public function show(int $id): ResponseInterface
    {
        [$reporte, $error] = $this->reporteVisible($id);
        if ($error !== null) {
            return $error;
        }

        $db      = db_connect();
        $gestor  = service('gestorReportes');
        $auth    = $this->auth();
        $nombre  = "CONCAT(u.nombre, ' ', u.apellidos)";

        $historial = $db->table('historial_estados h')
            ->select("h.id, h.comentario, h.created_at, ea.nombre AS estado_anterior, ea.color AS color_anterior,
                      en.nombre AS estado_nuevo, en.color AS color_nuevo, {$nombre} AS usuario, r.nombre AS rol", false)
            ->join('estados ea', 'ea.id = h.estado_anterior_id', 'left')
            ->join('estados en', 'en.id = h.estado_nuevo_id')
            ->join('usuarios u', 'u.id = h.usuario_id')
            ->join('roles r', 'r.id = u.rol_id')
            ->where('h.reporte_id', $id)->orderBy('h.created_at')->orderBy('h.id')
            ->get()->getResultArray();

        $evidencias = $db->table('evidencias e')
            ->select("e.id, e.nombre_original, e.mime, e.tamano, e.created_at, e.comentario_id, e.seguimiento_id, {$nombre} AS usuario", false)
            ->join('usuarios u', 'u.id = e.usuario_id')
            ->where('e.reporte_id', $id)->orderBy('e.id')
            ->get()->getResultArray();

        $comentarios = $db->table('comentarios c')
            ->select("c.id, c.comentario, c.created_at, c.usuario_id, {$nombre} AS usuario, r.nombre AS rol, r.perfil", false)
            ->join('usuarios u', 'u.id = c.usuario_id')
            ->join('roles r', 'r.id = u.rol_id')
            ->where('c.reporte_id', $id)->orderBy('c.created_at')->orderBy('c.id')
            ->get()->getResultArray();

        $seguimientos = $db->table('seguimientos s')
            ->select("s.id, s.accion, s.minutos, s.created_at, {$nombre} AS usuario, r.nombre AS rol", false)
            ->join('usuarios u', 'u.id = s.usuario_id')
            ->join('roles r', 'r.id = u.rol_id')
            ->where('s.reporte_id', $id)->orderBy('s.created_at')->orderBy('s.id')
            ->get()->getResultArray();

        $asignaciones = $db->table('asignaciones a')
            ->select("a.id, a.activa, a.notas, a.created_at, CONCAT(t.nombre, ' ', t.apellidos) AS tecnico, {$nombre} AS asignado_por", false)
            ->join('usuarios t', 't.id = a.tecnico_id')
            ->join('usuarios u', 'u.id = a.asignado_por')
            ->where('a.reporte_id', $id)->orderBy('a.id', 'DESC')
            ->get()->getResultArray();

        // Evidencias agrupadas en su comentario o seguimiento
        $porComentario  = [];
        $porSeguimiento = [];
        foreach ($evidencias as $e) {
            if ($e['comentario_id'] !== null) {
                $porComentario[$e['comentario_id']][] = $e;
            }
            if ($e['seguimiento_id'] !== null) {
                $porSeguimiento[$e['seguimiento_id']][] = $e;
            }
        }
        foreach ($comentarios as &$c) {
            $c['evidencias'] = $porComentario[$c['id']] ?? [];
        }
        unset($c);
        foreach ($seguimientos as &$s) {
            $s['evidencias'] = $porSeguimiento[$s['id']] ?? [];
        }
        unset($s);

        $puedeAtender = $gestor->puedeAtender($reporte, $auth);

        return $this->ok([
            'reporte'      => $reporte,
            'historial'    => $historial,
            'comentarios'  => $comentarios,
            'seguimientos' => $seguimientos,
            'evidencias'   => $evidencias,
            'asignaciones' => $asignaciones,
            'acciones'     => [
                'comentar'           => $auth->puede('reportes.comentar'),
                'asignar'            => $auth->puede('reportes.asignar') && (int) $reporte['estado_final'] === 0,
                'cambiar_estado'     => $auth->puede('reportes.cambiar_estado') && $puedeAtender,
                'cambiar_prioridad'  => $auth->puede('reportes.cambiar_prioridad') && $puedeAtender,
                'seguimiento'        => $auth->puede('seguimientos.registrar') && $puedeAtender
                                        && ((int) $reporte['estado_final'] === 0 || $auth->puede('reportes.ver_todos')),
                'estados_permitidos' => $gestor->estadosPermitidos($reporte, $auth),
            ],
        ]);
    }

    /**
     * POST /api/reportes/{id}/comentarios (multipart: comentario, evidencias[])
     */
    public function comentar(int $id): ResponseInterface
    {
        [, $error] = $this->reporteVisible($id);
        if ($error !== null) {
            return $error;
        }

        $datos = $this->entrada();
        if ($r = $this->validarDatos($datos, ['comentario' => 'permit_empty|max_length[2000]'])) {
            return $r;
        }

        return $this->manejar(function () use ($id, $datos): ResponseInterface {
            service('gestorReportes')->comentar($id, $this->auth()->id(), $datos['comentario'] ?? null, service('evidencias')->desdeSolicitud());

            return $this->ok(null, 'Comentario agregado.', 201);
        });
    }

    /**
     * POST /api/reportes/{id}/asignar { tecnico_id, notas }
     */
    public function asignar(int $id): ResponseInterface
    {
        $datos = $this->entrada();
        if ($r = $this->validarDatos($datos, [
            'tecnico_id' => 'required|is_natural_no_zero',
            'notas'      => 'permit_empty|max_length[255]',
        ], ['tecnico_id' => ['required' => 'Seleccione el responsable.']])) {
            return $r;
        }

        return $this->manejar(function () use ($id, $datos): ResponseInterface {
            service('gestorReportes')->asignar($id, (int) $datos['tecnico_id'], $this->auth()->id(), $datos['notas'] ?? null);

            return $this->ok(model(ReporteModel::class)->detalle($id), 'Responsable asignado.');
        });
    }

    /**
     * POST /api/reportes/{id}/estado { estado_id, comentario }
     */
    public function estado(int $id): ResponseInterface
    {
        [$reporte, $error] = $this->reporteAtendible($id);
        if ($error !== null) {
            return $error;
        }

        $datos = $this->entrada();
        if ($r = $this->validarDatos($datos, [
            'estado_id'  => 'required|is_natural_no_zero',
            'comentario' => 'permit_empty|max_length[255]',
        ], ['estado_id' => ['required' => 'Seleccione el nuevo estado.']])) {
            return $r;
        }

        return $this->manejar(function () use ($id, $datos): ResponseInterface {
            service('gestorReportes')->cambiarEstado(
                $id,
                (int) $datos['estado_id'],
                $this->auth()->id(),
                $datos['comentario'] ?? null,
                $this->auth()->puede('reportes.ver_todos')
            );

            return $this->ok(model(ReporteModel::class)->detalle($id), 'Estado actualizado.');
        });
    }

    /**
     * POST /api/reportes/{id}/prioridad { prioridad_id }
     */
    public function prioridad(int $id): ResponseInterface
    {
        [, $error] = $this->reporteAtendible($id);
        if ($error !== null) {
            return $error;
        }

        $datos = $this->entrada();
        if ($r = $this->validarDatos($datos, ['prioridad_id' => 'required|is_natural_no_zero'])) {
            return $r;
        }

        return $this->manejar(function () use ($id, $datos): ResponseInterface {
            service('gestorReportes')->cambiarPrioridad($id, (int) $datos['prioridad_id'], $this->auth()->id());

            return $this->ok(model(ReporteModel::class)->detalle($id), 'Prioridad actualizada.');
        });
    }

    /**
     * POST /api/reportes/{id}/seguimientos (multipart: accion, minutos, estado_id, evidencias[])
     */
    public function seguimiento(int $id): ResponseInterface
    {
        [, $error] = $this->reporteAtendible($id);
        if ($error !== null) {
            return $error;
        }

        $datos = $this->entrada();
        if ($r = $this->validarDatos($datos, [
            'accion'    => 'required|min_length[5]|max_length[3000]',
            'minutos'   => 'permit_empty|is_natural|less_than_equal_to[10000]',
            'estado_id' => 'permit_empty|is_natural_no_zero',
        ], ['accion' => ['required' => 'Describa la acción realizada.', 'min_length' => 'Describa la acción con al menos 5 caracteres.']])) {
            return $r;
        }

        $estadoId = $this->entero($datos['estado_id'] ?? null);
        if ($estadoId !== null && ! $this->auth()->puede('reportes.cambiar_estado')) {
            return $this->error('No tiene permiso para cambiar el estado.', 403);
        }

        return $this->manejar(function () use ($id, $datos, $estadoId): ResponseInterface {
            service('gestorReportes')->registrarSeguimiento(
                $id,
                $this->auth()->id(),
                (string) $datos['accion'],
                $this->entero($datos['minutos'] ?? null),
                $estadoId,
                service('evidencias')->desdeSolicitud(),
                $this->auth()->puede('reportes.ver_todos')
            );

            return $this->ok(model(ReporteModel::class)->detalle($id), 'Seguimiento registrado.', 201);
        });
    }

    /**
     * GET /api/seguimientos/mios: bitácora del personal de atención.
     */
    public function misSeguimientos(): ResponseInterface
    {
        $filas = db_connect()->table('seguimientos s')
            ->select('s.id, s.accion, s.minutos, s.created_at, r.id AS reporte_id, r.folio, r.titulo, e.nombre AS estado, e.color AS estado_color,
                      (SELECT COUNT(*) FROM evidencias ev WHERE ev.seguimiento_id = s.id) AS evidencias')
            ->join('reportes r', 'r.id = s.reporte_id')
            ->join('estados e', 'e.id = r.estado_id')
            ->where('s.usuario_id', $this->auth()->id())
            ->orderBy('s.created_at', 'DESC')->orderBy('s.id', 'DESC')
            ->limit(200)
            ->get()->getResultArray();

        return $this->ok($filas);
    }

    // ------------------------------------------------------------------

    /**
     * Ámbito del listado según el parámetro y los permisos del usuario.
     */
    private function ambitoSolicitado(): ?string
    {
        $auth     = $this->auth();
        $ambito   = (string) $this->request->getGet('ambito');
        $permisos = [
            ReporteModel::AMBITO_TODOS     => 'reportes.ver_todos',
            ReporteModel::AMBITO_ASIGNADOS => 'reportes.ver_asignados',
            ReporteModel::AMBITO_PROPIOS   => 'reportes.ver_propios',
        ];

        if ($ambito === '') {
            foreach ($permisos as $a => $permiso) {
                if ($auth->puede($permiso)) {
                    return $a;
                }
            }

            return null;
        }

        return isset($permisos[$ambito]) && $auth->puede($permisos[$ambito]) ? $ambito : null;
    }

    /**
     * @return array{0: array|null, 1: ResponseInterface|null}
     */
    private function reporteVisible(int $id): array
    {
        $reporte = model(ReporteModel::class)->detalle($id);

        if ($reporte === null) {
            return [null, $this->error('El reporte no existe.', 404)];
        }

        if (! service('gestorReportes')->puedeVer($reporte, $this->auth())) {
            return [null, $this->error('No tiene acceso a este reporte.', 403)];
        }

        return [$reporte, null];
    }

    /**
     * @return array{0: array|null, 1: ResponseInterface|null}
     */
    private function reporteAtendible(int $id): array
    {
        [$reporte, $error] = $this->reporteVisible($id);
        if ($error !== null) {
            return [null, $error];
        }

        if (! service('gestorReportes')->puedeAtender($reporte, $this->auth())) {
            return [null, $this->error('Solo el responsable asignado o un administrador puede atender este reporte.', 403)];
        }

        return [$reporte, null];
    }
}
