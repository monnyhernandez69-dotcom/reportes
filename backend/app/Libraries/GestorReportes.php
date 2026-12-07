<?php

namespace App\Libraries;

use App\Exceptions\ReglaNegocioException;
use App\Models\ReporteModel;
use CodeIgniter\Database\BaseConnection;
use CodeIgniter\HTTP\Files\UploadedFile;
use Config\Database;
use Throwable;

/**
 * Reglas de negocio de los reportes.
 *
 * Cada operación que cambia un reporte se ejecuta en una transacción. Todo cambio
 * de estado guarda en la misma transacción su registro en historial_estados
 * (estado anterior, estado nuevo, fecha y usuario).
 */
class GestorReportes
{
    private BaseConnection $db;

    public function __construct()
    {
        $this->db = Database::connect();
    }

    // ------------------------------------------------------------------
    // Permisos sobre un reporte concreto
    // ------------------------------------------------------------------

    /**
     * ¿Puede el usuario consultar este reporte (detalle, evidencias)?
     */
    public function puedeVer(array $reporte, Autorizacion $auth): bool
    {
        if ($auth->puede('reportes.ver_todos')) {
            return true;
        }

        if ($auth->puede('reportes.ver_propios') && (int) $reporte['usuario_id'] === $auth->id()) {
            return true;
        }

        return $auth->puede('reportes.ver_asignados')
            && $reporte['tecnico_id'] !== null
            && (int) $reporte['tecnico_id'] === $auth->id();
    }

    /**
     * ¿Puede atender el reporte (cambiar estado, registrar seguimiento)?
     * Solo el responsable asignado o quien ve todos los reportes.
     */
    public function puedeAtender(array $reporte, Autorizacion $auth): bool
    {
        if ($auth->puede('reportes.ver_todos')) {
            return true;
        }

        return $reporte['tecnico_id'] !== null && (int) $reporte['tecnico_id'] === $auth->id();
    }

    /**
     * Estados que el usuario puede asignar a este reporte.
     */
    public function estadosPermitidos(array $reporte, Autorizacion $auth): array
    {
        if (! $auth->puede('reportes.cambiar_estado') || ! $this->puedeAtender($reporte, $auth)) {
            return [];
        }

        $b = $this->db->table('estados')->where('activo', 1)->where('id !=', $reporte['estado_id'])->orderBy('orden');

        if (! $auth->puede('reportes.ver_todos')) {
            if ((int) $reporte['estado_final'] === 1) {
                return [];
            }
            $b->where('uso_atencion', 1);
        }

        return $b->get()->getResultArray();
    }

    // ------------------------------------------------------------------
    // Operaciones
    // ------------------------------------------------------------------

    /**
     * Registra un reporte nuevo con folio único, estado Pendiente y evidencias opcionales.
     *
     * @param list<UploadedFile> $archivos
     */
    public function crear(array $d, array $archivos, int $usuarioId): int
    {
        $this->validarUbicacionYCatalogos($d);
        service('evidencias')->validar($archivos);

        $pendiente = $this->estadoPorClave('pendiente');
        $ahora     = date('Y-m-d H:i:s');

        return $this->enTransaccion(function () use ($d, $archivos, $usuarioId, $pendiente, $ahora): int {
            $this->db->table('reportes')->insert([
                'folio'        => 'TMP-' . bin2hex(random_bytes(8)),
                'usuario_id'   => $usuarioId,
                'edificio_id'  => (int) $d['edificio_id'],
                'area_id'      => (int) $d['area_id'],
                'categoria_id' => (int) $d['categoria_id'],
                'prioridad_id' => (int) $d['prioridad_id'],
                'estado_id'    => (int) $pendiente['id'],
                'titulo'       => trim($d['titulo']),
                'descripcion'  => trim($d['descripcion']),
                'created_at'   => $ahora,
                'updated_at'   => $ahora,
            ]);
            $id = (int) $this->db->insertID();

            $this->db->table('reportes')->where('id', $id)->update(['folio' => ReporteModel::generarFolio($id, $ahora)]);

            $this->db->table('historial_estados')->insert([
                'reporte_id'         => $id,
                'estado_anterior_id' => null,
                'estado_nuevo_id'    => (int) $pendiente['id'],
                'usuario_id'         => $usuarioId,
                'comentario'         => 'Reporte registrado.',
                'created_at'         => $ahora,
            ]);

            $this->guardarEvidencias($archivos, $id, $usuarioId);

            return $id;
        });
    }

    /**
     * Cambia el estado de un reporte y registra el historial en la misma transacción.
     */
    public function cambiarEstado(int $reporteId, int $estadoId, int $usuarioId, ?string $comentario, bool $esAdmin): void
    {
        $this->enTransaccion(function () use ($reporteId, $estadoId, $usuarioId, $comentario, $esAdmin): void {
            $actual = $this->bloquearReporte($reporteId);
            $nuevo  = $this->validarEstadoNuevo($actual, $estadoId, $esAdmin);
            $this->aplicarCambioEstado($actual, $nuevo, $usuarioId, $comentario);
        });
    }

    /**
     * Asigna (o reasigna) un responsable. Si el reporte estaba Pendiente pasa a Asignado.
     */
    public function asignar(int $reporteId, int $tecnicoId, int $adminId, ?string $notas): void
    {
        $tecnico = $this->db->table('usuarios u')
            ->select("u.id, CONCAT(u.nombre, ' ', u.apellidos) AS nombre", false)
            ->join('rol_permiso rp', 'rp.rol_id = u.rol_id')
            ->join('permisos p', 'p.id = rp.permiso_id')
            ->where('u.id', $tecnicoId)
            ->where('u.activo', 1)
            ->where('p.clave', 'reportes.ver_asignados')
            ->get()->getRowArray();

        if ($tecnico === null) {
            throw new ReglaNegocioException('El responsable no existe, está inactivo o no pertenece al personal de atención.', 422, ['tecnico_id' => 'Responsable no válido.']);
        }

        $this->enTransaccion(function () use ($reporteId, $tecnico, $adminId, $notas): void {
            $actual = $this->bloquearReporte($reporteId);

            if ((int) $actual['es_final'] === 1) {
                throw new ReglaNegocioException('El reporte está cerrado. Cambie su estado antes de reasignarlo.', 409);
            }

            $vigente = $this->db->table('asignaciones')->where('reporte_id', $reporteId)->where('activa', 1)->get()->getRowArray();
            if ($vigente !== null && (int) $vigente['tecnico_id'] === (int) $tecnico['id']) {
                throw new ReglaNegocioException('El reporte ya está asignado a ese responsable.', 409);
            }

            $ahora = date('Y-m-d H:i:s');
            $this->db->table('asignaciones')->where('reporte_id', $reporteId)->update(['activa' => 0]);
            $this->db->table('asignaciones')->insert([
                'reporte_id'   => $reporteId,
                'tecnico_id'   => (int) $tecnico['id'],
                'asignado_por' => $adminId,
                'activa'       => 1,
                'notas'        => $notas !== null && trim($notas) !== '' ? mb_substr(trim($notas), 0, 255) : null,
                'created_at'   => $ahora,
            ]);

            $texto = ($vigente === null ? 'Asignado a ' : 'Reasignado a ') . $tecnico['nombre'] . '.';

            if ($actual['estado_clave'] === 'pendiente') {
                $this->aplicarCambioEstado($actual, $this->estadoPorClave('asignado'), $adminId, $texto);
            } else {
                $this->db->table('reportes')->where('id', $reporteId)->update(['updated_at' => $ahora]);
                $this->db->table('seguimientos')->insert([
                    'reporte_id' => $reporteId,
                    'usuario_id' => $adminId,
                    'accion'     => $texto,
                    'created_at' => $ahora,
                ]);
            }
        });
    }

    /**
     * Registra una acción realizada por el personal de atención, con evidencias
     * y cambio de estado opcionales.
     *
     * @param list<UploadedFile> $archivos
     */
    public function registrarSeguimiento(int $reporteId, int $usuarioId, string $accion, ?int $minutos, ?int $estadoId, array $archivos, bool $esAdmin): int
    {
        service('evidencias')->validar($archivos);

        return $this->enTransaccion(function () use ($reporteId, $usuarioId, $accion, $minutos, $estadoId, $archivos, $esAdmin): int {
            $actual = $this->bloquearReporte($reporteId);

            if (! $esAdmin && (int) $actual['es_final'] === 1) {
                throw new ReglaNegocioException('El reporte está cerrado; ya no admite seguimientos.', 409);
            }

            $nuevo = null;
            if ($estadoId !== null && $estadoId !== (int) $actual['estado_id']) {
                $nuevo = $this->validarEstadoNuevo($actual, $estadoId, $esAdmin);
            }

            $this->db->table('seguimientos')->insert([
                'reporte_id' => $reporteId,
                'usuario_id' => $usuarioId,
                'accion'     => trim($accion),
                'minutos'    => $minutos,
                'created_at' => date('Y-m-d H:i:s'),
            ]);
            $seguimientoId = (int) $this->db->insertID();

            $this->guardarEvidencias($archivos, $reporteId, $usuarioId, null, $seguimientoId);

            if ($nuevo !== null) {
                $this->aplicarCambioEstado($actual, $nuevo, $usuarioId, mb_substr(trim($accion), 0, 255));
            } else {
                $this->db->table('reportes')->where('id', $reporteId)->update(['updated_at' => date('Y-m-d H:i:s')]);
            }

            return $seguimientoId;
        });
    }

    /**
     * Agrega un comentario y/o evidencias al reporte.
     *
     * @param list<UploadedFile> $archivos
     */
    public function comentar(int $reporteId, int $usuarioId, ?string $texto, array $archivos): void
    {
        $texto = $texto !== null ? trim($texto) : '';

        if ($texto === '' && $archivos === []) {
            throw new ReglaNegocioException('Escriba un comentario o adjunte al menos una evidencia.', 422, ['comentario' => 'Campo requerido.']);
        }

        service('evidencias')->validar($archivos);

        $this->enTransaccion(function () use ($reporteId, $usuarioId, $texto, $archivos): void {
            $this->bloquearReporte($reporteId);
            $ahora        = date('Y-m-d H:i:s');
            $comentarioId = null;

            if ($texto !== '') {
                $this->db->table('comentarios')->insert([
                    'reporte_id' => $reporteId,
                    'usuario_id' => $usuarioId,
                    'comentario' => $texto,
                    'created_at' => $ahora,
                ]);
                $comentarioId = (int) $this->db->insertID();
            }

            $this->guardarEvidencias($archivos, $reporteId, $usuarioId, $comentarioId);
            $this->db->table('reportes')->where('id', $reporteId)->update(['updated_at' => $ahora]);
        });
    }

    /**
     * Cambia la prioridad y deja constancia en los seguimientos.
     */
    public function cambiarPrioridad(int $reporteId, int $prioridadId, int $usuarioId): void
    {
        $prioridad = $this->db->table('prioridades')->where('id', $prioridadId)->where('activo', 1)->get()->getRowArray();
        if ($prioridad === null) {
            throw new ReglaNegocioException('La prioridad no existe o está inactiva.', 422, ['prioridad_id' => 'Prioridad no válida.']);
        }

        $this->enTransaccion(function () use ($reporteId, $prioridad, $usuarioId): void {
            $actual = $this->bloquearReporte($reporteId);

            if ((int) $actual['prioridad_id'] === (int) $prioridad['id']) {
                throw new ReglaNegocioException('El reporte ya tiene esa prioridad.', 409);
            }

            $anterior = $this->db->table('prioridades')->select('nombre')->where('id', $actual['prioridad_id'])->get()->getRowArray();
            $ahora    = date('Y-m-d H:i:s');

            $this->db->table('reportes')->where('id', $reporteId)->update(['prioridad_id' => (int) $prioridad['id'], 'updated_at' => $ahora]);
            $this->db->table('seguimientos')->insert([
                'reporte_id' => $reporteId,
                'usuario_id' => $usuarioId,
                'accion'     => sprintf('Prioridad cambiada de %s a %s.', $anterior['nombre'] ?? '—', $prioridad['nombre']),
                'created_at' => $ahora,
            ]);
        });
    }

    // ------------------------------------------------------------------
    // Auxiliares
    // ------------------------------------------------------------------

    /**
     * Ejecuta la función en una transacción; si falla, revierte la base de datos
     * y elimina los archivos que se hubieran guardado.
     *
     * @template T
     * @param callable(): T $fn
     * @return T
     */
    private function enTransaccion(callable $fn): mixed
    {
        $this->db->transBegin();

        try {
            $resultado = $fn();

            if ($this->db->transStatus() === false) {
                throw new \RuntimeException('La transacción no pudo completarse.');
            }

            $this->db->transCommit();

            return $resultado;
        } catch (Throwable $e) {
            $this->db->transRollback();
            service('evidencias')->revertir();

            throw $e;
        }
    }

    /**
     * Lee el reporte con bloqueo de fila (SELECT ... FOR UPDATE) para evitar
     * cambios concurrentes durante la transacción.
     */
    private function bloquearReporte(int $reporteId): array
    {
        $fila = $this->db->query(
            'SELECT r.id, r.estado_id, r.prioridad_id, s.clave AS estado_clave, s.es_final
               FROM reportes r JOIN estados s ON s.id = r.estado_id
              WHERE r.id = ? FOR UPDATE',
            [$reporteId]
        )->getRowArray();

        if ($fila === null) {
            throw new ReglaNegocioException('El reporte no existe.', 404);
        }

        return $fila;
    }

    private function validarEstadoNuevo(array $actual, int $estadoId, bool $esAdmin): array
    {
        $nuevo = $this->db->table('estados')->where('id', $estadoId)->where('activo', 1)->get()->getRowArray();

        if ($nuevo === null) {
            throw new ReglaNegocioException('El estado no existe o está inactivo.', 422, ['estado_id' => 'Estado no válido.']);
        }

        if ((int) $nuevo['id'] === (int) $actual['estado_id']) {
            throw new ReglaNegocioException('El reporte ya se encuentra en ese estado.', 409);
        }

        if (! $esAdmin) {
            if ((int) $actual['es_final'] === 1) {
                throw new ReglaNegocioException('El reporte está cerrado; solo un administrador puede reabrirlo.', 403);
            }
            if ((int) $nuevo['uso_atencion'] !== 1) {
                throw new ReglaNegocioException('Su perfil no puede asignar el estado «' . $nuevo['nombre'] . '».', 403);
            }
        }

        return $nuevo;
    }

    /**
     * Actualiza el estado del reporte e inserta el historial. Debe llamarse dentro de una transacción.
     */
    private function aplicarCambioEstado(array $actual, array $nuevo, int $usuarioId, ?string $comentario): void
    {
        $ahora = date('Y-m-d H:i:s');

        $this->db->table('reportes')->where('id', $actual['id'])->update([
            'estado_id'      => (int) $nuevo['id'],
            'fecha_solucion' => $nuevo['clave'] === 'solucionado' ? $ahora : null,
            'updated_at'     => $ahora,
        ]);

        $this->db->table('historial_estados')->insert([
            'reporte_id'         => (int) $actual['id'],
            'estado_anterior_id' => (int) $actual['estado_id'],
            'estado_nuevo_id'    => (int) $nuevo['id'],
            'usuario_id'         => $usuarioId,
            'comentario'         => $comentario !== null && trim($comentario) !== '' ? mb_substr(trim($comentario), 0, 255) : null,
            'created_at'         => $ahora,
        ]);
    }

    /**
     * @param list<UploadedFile> $archivos
     */
    private function guardarEvidencias(array $archivos, int $reporteId, int $usuarioId, ?int $comentarioId = null, ?int $seguimientoId = null): void
    {
        $almacen = service('evidencias');

        foreach ($archivos as $archivo) {
            $meta = $almacen->guardar($archivo);
            $this->db->table('evidencias')->insert($meta + [
                'reporte_id'     => $reporteId,
                'usuario_id'     => $usuarioId,
                'comentario_id'  => $comentarioId,
                'seguimiento_id' => $seguimientoId,
                'created_at'     => date('Y-m-d H:i:s'),
            ]);
        }
    }

    private function estadoPorClave(string $clave): array
    {
        $estado = $this->db->table('estados')->where('clave', $clave)->get()->getRowArray();

        if ($estado === null) {
            throw new \RuntimeException("Falta el estado del sistema «{$clave}» en el catálogo.");
        }

        return $estado;
    }

    /**
     * Valida en el servidor que el área pertenezca al edificio y que los catálogos estén activos.
     */
    private function validarUbicacionYCatalogos(array $d): void
    {
        $errores = [];

        $edificio = $this->db->table('edificios')->where('id', (int) $d['edificio_id'])->where('activo', 1)->countAllResults();
        if ($edificio === 0) {
            $errores['edificio_id'] = 'El edificio no existe o está inactivo.';
        } else {
            $area = $this->db->table('areas')
                ->where('id', (int) $d['area_id'])
                ->where('edificio_id', (int) $d['edificio_id'])
                ->where('activo', 1)
                ->countAllResults();
            if ($area === 0) {
                $errores['area_id'] = 'El área seleccionada no pertenece al edificio indicado.';
            }
        }

        if ($this->db->table('categorias')->where('id', (int) $d['categoria_id'])->where('activo', 1)->countAllResults() === 0) {
            $errores['categoria_id'] = 'La categoría no existe o está inactiva.';
        }

        if ($this->db->table('prioridades')->where('id', (int) $d['prioridad_id'])->where('activo', 1)->countAllResults() === 0) {
            $errores['prioridad_id'] = 'La prioridad no existe o está inactiva.';
        }

        if ($errores !== []) {
            throw new ReglaNegocioException('Revise los datos del reporte.', 422, $errores);
        }
    }
}
