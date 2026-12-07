<?php

namespace App\Models;

use CodeIgniter\Database\BaseBuilder;
use CodeIgniter\Model;

class ReporteModel extends Model
{
    protected $table         = 'reportes';
    protected $primaryKey    = 'id';
    protected $returnType    = 'array';
    protected $useTimestamps = true;
    protected $allowedFields = [
        'folio', 'usuario_id', 'edificio_id', 'area_id', 'categoria_id',
        'prioridad_id', 'estado_id', 'titulo', 'descripcion', 'fecha_solucion',
    ];

    /** Ámbitos de consulta según el perfil. */
    public const AMBITO_PROPIOS   = 'propios';
    public const AMBITO_ASIGNADOS = 'asignados';
    public const AMBITO_TODOS     = 'todos';

    /**
     * Consulta base con todos los datos descriptivos del reporte.
     */
    public function consultaBase(): BaseBuilder
    {
        return $this->db->table('reportes r')
            ->select(
                "r.id, r.folio, r.titulo, r.descripcion, r.created_at, r.updated_at, r.fecha_solucion,
                 r.usuario_id, r.edificio_id, r.area_id, r.categoria_id, r.prioridad_id, r.estado_id,
                 e.nombre AS edificio, a.nombre AS area, c.nombre AS categoria,
                 p.nombre AS prioridad, p.color AS prioridad_color, p.nivel AS prioridad_nivel,
                 s.nombre AS estado, s.clave AS estado_clave, s.color AS estado_color, s.es_final AS estado_final,
                 CONCAT(u.nombre, ' ', u.apellidos) AS reportante, u.tipo AS reportante_tipo, u.email AS reportante_email,
                 asg.tecnico_id, CONCAT(t.nombre, ' ', t.apellidos) AS tecnico, asg.created_at AS fecha_asignacion",
                false
            )
            ->join('edificios e', 'e.id = r.edificio_id')
            ->join('areas a', 'a.id = r.area_id')
            ->join('categorias c', 'c.id = r.categoria_id')
            ->join('prioridades p', 'p.id = r.prioridad_id')
            ->join('estados s', 's.id = r.estado_id')
            ->join('usuarios u', 'u.id = r.usuario_id')
            ->join('asignaciones asg', 'asg.reporte_id = r.id AND asg.activa = 1', 'left')
            ->join('usuarios t', 't.id = asg.tecnico_id', 'left');
    }

    /**
     * Listado filtrado. El ámbito limita qué reportes puede ver el usuario.
     *
     * @param array<string, mixed> $filtros
     */
    public function consultar(array $filtros, string $ambito, int $usuarioId): array
    {
        $b = $this->consultaBase();

        if ($ambito === self::AMBITO_PROPIOS) {
            $b->where('r.usuario_id', $usuarioId);
        } elseif ($ambito === self::AMBITO_ASIGNADOS) {
            $b->where('asg.tecnico_id', $usuarioId);
        }

        $this->aplicarFiltros($b, $filtros);

        return $b->orderBy('r.created_at', 'DESC')->orderBy('r.id', 'DESC')->get()->getResultArray();
    }

    /**
     * @param array<string, mixed> $f
     */
    public function aplicarFiltros(BaseBuilder $b, array $f): void
    {
        foreach (['estado_id', 'prioridad_id', 'categoria_id', 'edificio_id', 'area_id', 'usuario_id'] as $campo) {
            if (isset($f[$campo]) && ctype_digit((string) $f[$campo])) {
                $b->where('r.' . $campo, (int) $f[$campo]);
            }
        }

        if (isset($f['tecnico_id']) && $f['tecnico_id'] !== '') {
            if ($f['tecnico_id'] === 'sin') {
                $b->where('asg.id IS NULL', null, false);
            } elseif (ctype_digit((string) $f['tecnico_id'])) {
                $b->where('asg.tecnico_id', (int) $f['tecnico_id']);
            }
        }

        if (! empty($f['abiertos'])) {
            $b->where('s.es_final', 0);
        }

        if (! empty($f['desde']) && $this->esFecha($f['desde'])) {
            $b->where('r.created_at >=', $f['desde'] . ' 00:00:00');
        }

        if (! empty($f['hasta']) && $this->esFecha($f['hasta'])) {
            $b->where('r.created_at <=', $f['hasta'] . ' 23:59:59');
        }

        $q = trim((string) ($f['q'] ?? ''));
        if ($q !== '') {
            $b->groupStart()
                ->like('r.folio', $q)
                ->orLike('r.titulo', $q)
                ->orLike('r.descripcion', $q)
                ->groupEnd();
        }
    }

    private function esFecha(string $valor): bool
    {
        $d = \DateTime::createFromFormat('Y-m-d', $valor);

        return $d !== false && $d->format('Y-m-d') === $valor;
    }

    /**
     * Un reporte con sus datos descriptivos, o null.
     */
    public function detalle(int $id): ?array
    {
        return $this->consultaBase()->where('r.id', $id)->get()->getRowArray();
    }

    /**
     * Folio único: REP-AAAA-NNNNN, basado en el id autoincremental.
     */
    public static function generarFolio(int $id, ?string $fecha = null): string
    {
        $anio = $fecha !== null ? substr($fecha, 0, 4) : date('Y');

        return sprintf('REP-%s-%05d', $anio, $id);
    }
}
