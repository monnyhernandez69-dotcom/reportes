<?php

namespace App\Controllers\Api;

use CodeIgniter\HTTP\ResponseInterface;

/**
 * CRUD de catálogos para el administrador: edificios, áreas, categorías,
 * prioridades y estados.
 *
 * Un registro vinculado con otros datos (por ejemplo, una categoría usada en
 * reportes) no se elimina: se desactiva para conservar el historial.
 */
class CatalogosAdmin extends ApiController
{
    private const COLORES = 'in_list[primary,secondary,success,danger,warning,info,dark]';

    /** Estados que usa la lógica del sistema: no se eliminan, desactivan ni cambian de clave. */
    private const ESTADOS_SISTEMA = ['pendiente', 'asignado', 'solucionado'];

    private function definiciones(): array
    {
        return [
            'edificios' => [
                'campos'      => ['clave', 'nombre', 'descripcion', 'activo'],
                'reglas'      => [
                    'clave'       => 'required|max_length[20]|is_unique[edificios.clave,id,{id}]',
                    'nombre'      => 'required|max_length[100]',
                    'descripcion' => 'permit_empty|max_length[255]',
                ],
                'orden'       => 'nombre',
                'referencias' => [['areas', 'edificio_id', 'áreas'], ['reportes', 'edificio_id', 'reportes']],
            ],
            'areas' => [
                'campos'      => ['edificio_id', 'nombre', 'descripcion', 'activo'],
                'reglas'      => [
                    'edificio_id' => 'required|is_natural_no_zero|is_not_unique[edificios.id]',
                    'nombre'      => 'required|max_length[100]',
                    'descripcion' => 'permit_empty|max_length[255]',
                ],
                'orden'       => 'nombre',
                'referencias' => [['reportes', 'area_id', 'reportes']],
            ],
            'categorias' => [
                'campos'      => ['nombre', 'descripcion', 'activo'],
                'reglas'      => [
                    'nombre'      => 'required|max_length[80]|is_unique[categorias.nombre,id,{id}]',
                    'descripcion' => 'permit_empty|max_length[255]',
                ],
                'orden'       => 'nombre',
                'referencias' => [['reportes', 'categoria_id', 'reportes']],
            ],
            'prioridades' => [
                'campos'      => ['nombre', 'nivel', 'color', 'activo'],
                'reglas'      => [
                    'nombre' => 'required|max_length[40]|is_unique[prioridades.nombre,id,{id}]',
                    'nivel'  => 'required|is_natural_no_zero|less_than_equal_to[10]',
                    'color'  => 'required|' . self::COLORES,
                ],
                'orden'       => 'nivel',
                'referencias' => [['reportes', 'prioridad_id', 'reportes']],
            ],
            'estados' => [
                'campos'      => ['clave', 'nombre', 'color', 'orden', 'es_final', 'uso_atencion', 'activo'],
                'reglas'      => [
                    'clave'        => 'required|max_length[30]|alpha_dash|is_unique[estados.clave,id,{id}]',
                    'nombre'       => 'required|max_length[40]|is_unique[estados.nombre,id,{id}]',
                    'color'        => 'required|' . self::COLORES,
                    'orden'        => 'required|is_natural|less_than_equal_to[99]',
                    'es_final'     => 'permit_empty|in_list[0,1]',
                    'uso_atencion' => 'permit_empty|in_list[0,1]',
                ],
                'orden'       => 'orden',
                'referencias' => [
                    ['reportes', 'estado_id', 'reportes'],
                    ['historial_estados', 'estado_nuevo_id', 'registros de historial'],
                    ['historial_estados', 'estado_anterior_id', 'registros de historial'],
                ],
            ],
        ];
    }

    private function definicion(string $tipo): ?array
    {
        return $this->definiciones()[$tipo] ?? null;
    }

    public function index(string $tipo): ResponseInterface
    {
        $def = $this->definicion($tipo);
        if ($def === null) {
            return $this->error('Catálogo no encontrado.', 404);
        }

        $db = db_connect();
        $b  = $db->table($tipo . ' t')->select('t.*');

        if ($tipo === 'areas') {
            $b->select('ed.nombre AS edificio')->join('edificios ed', 'ed.id = t.edificio_id');
            if ($edificio = $this->entero($this->request->getGet('edificio_id'))) {
                $b->where('t.edificio_id', $edificio);
            }
        }

        // Número de registros vinculados: indica si el elemento puede eliminarse.
        $usos = [];
        foreach ($def['referencias'] as [$tabla, $columna]) {
            $usos[] = "(SELECT COUNT(*) FROM {$tabla} x WHERE x.{$columna} = t.id)";
        }
        $b->select('(' . implode(' + ', $usos) . ') AS vinculados', false);

        $filas = $b->orderBy('t.' . $def['orden'])->get()->getResultArray();

        if ($tipo === 'estados') {
            foreach ($filas as &$f) {
                $f['es_sistema'] = in_array($f['clave'], self::ESTADOS_SISTEMA, true) ? 1 : 0;
            }
        }

        return $this->ok($filas);
    }

    public function create(string $tipo): ResponseInterface
    {
        return $this->guardar($tipo, null);
    }

    public function update(string $tipo, int $id): ResponseInterface
    {
        return $this->guardar($tipo, $id);
    }

    private function guardar(string $tipo, ?int $id): ResponseInterface
    {
        $def = $this->definicion($tipo);
        if ($def === null) {
            return $this->error('Catálogo no encontrado.', 404);
        }

        $db     = db_connect();
        $actual = null;
        if ($id !== null) {
            $actual = $db->table($tipo)->where('id', $id)->get()->getRowArray();
            if ($actual === null) {
                return $this->error('El registro no existe.', 404);
            }
        }

        $entrada = $this->entrada();
        $datos   = [];
        foreach ($def['campos'] as $campo) {
            $valor = $entrada[$campo] ?? null;
            if (in_array($campo, ['activo', 'es_final', 'uso_atencion'], true)) {
                $valor = filter_var($valor ?? ($campo === 'activo' ? true : false), FILTER_VALIDATE_BOOLEAN) ? 1 : 0;
            } elseif (is_string($valor)) {
                $valor = trim($valor);
            }
            $datos[$campo] = $valor;
        }
        if ($tipo === 'estados' && isset($datos['clave'])) {
            $datos['clave'] = strtolower((string) $datos['clave']);
        }

        $reglas = $def['reglas'] + ['id' => 'permit_empty|is_natural_no_zero'];
        if ($r = $this->validarDatos($datos + ['id' => $id ?? ''], $reglas)) {
            return $r;
        }

        // Reglas adicionales
        if ($tipo === 'areas') {
            $duplicada = $db->table('areas')
                ->where('edificio_id', (int) $datos['edificio_id'])
                ->where('nombre', $datos['nombre'])
                ->where('id !=', $id ?? 0)
                ->countAllResults();
            if ($duplicada > 0) {
                return $this->error('Ya existe un área con ese nombre en el edificio.', 422, ['nombre' => 'Nombre duplicado en el edificio.']);
            }
            if ($actual !== null && (int) $actual['edificio_id'] !== (int) $datos['edificio_id']
                && $db->table('reportes')->where('area_id', $id)->countAllResults() > 0) {
                return $this->error('El área tiene reportes; no puede cambiar de edificio.', 409);
            }
        }

        if ($tipo === 'estados' && $actual !== null && in_array($actual['clave'], self::ESTADOS_SISTEMA, true)) {
            if ($datos['clave'] !== $actual['clave'] || $datos['activo'] === 0) {
                return $this->error('Es un estado del sistema: no puede cambiar su clave ni desactivarse.', 409);
            }
        }

        $ahora = date('Y-m-d H:i:s');
        if ($id === null) {
            $db->table($tipo)->insert($datos + ['created_at' => $ahora, 'updated_at' => $ahora]);
            $id = (int) $db->insertID();
            $mensaje = 'Registro creado.';
            $codigo  = 201;
        } else {
            $db->table($tipo)->where('id', $id)->update($datos + ['updated_at' => $ahora]);
            $mensaje = 'Registro actualizado.';
            $codigo  = 200;
        }

        return $this->ok($db->table($tipo)->where('id', $id)->get()->getRowArray(), $mensaje, $codigo);
    }

    public function delete(string $tipo, int $id): ResponseInterface
    {
        $def = $this->definicion($tipo);
        if ($def === null) {
            return $this->error('Catálogo no encontrado.', 404);
        }

        $db       = db_connect();
        $registro = $db->table($tipo)->where('id', $id)->get()->getRowArray();
        if ($registro === null) {
            return $this->error('El registro no existe.', 404);
        }

        if ($tipo === 'estados' && in_array($registro['clave'], self::ESTADOS_SISTEMA, true)) {
            return $this->error('Es un estado del sistema y no puede eliminarse.', 409);
        }

        // Protección de registros vinculados (además de las claves foráneas RESTRICT).
        $vinculos = [];
        foreach ($def['referencias'] as [$tabla, $columna, $descripcion]) {
            $n = $db->table($tabla)->where($columna, $id)->countAllResults();
            if ($n > 0) {
                $vinculos[$descripcion] = ($vinculos[$descripcion] ?? 0) + $n;
            }
        }

        if ($vinculos !== []) {
            $detalle = implode(', ', array_map(static fn ($d, $n) => "{$n} {$d}", array_keys($vinculos), $vinculos));

            return $this->error(
                "No se puede eliminar porque tiene {$detalle} vinculados. Desactívelo para conservar el historial.",
                409
            );
        }

        return $this->manejar(function () use ($db, $tipo, $id): ResponseInterface {
            $db->table($tipo)->where('id', $id)->delete();

            return $this->ok(null, 'Registro eliminado.');
        });
    }
}
