<?php

namespace App\Controllers\Api;

use CodeIgniter\HTTP\ResponseInterface;

/**
 * Roles y su matriz de permisos.
 */
class Roles extends ApiController
{
    public function index(): ResponseInterface
    {
        $db    = db_connect();
        $roles = $db->table('roles r')
            ->select('r.*, (SELECT COUNT(*) FROM usuarios u WHERE u.rol_id = r.id) AS usuarios')
            ->orderBy('r.id')
            ->get()->getResultArray();

        $asignados = $db->table('rol_permiso')->get()->getResultArray();
        foreach ($roles as &$rol) {
            $rol['permisos'] = array_values(array_map(
                'intval',
                array_column(array_filter($asignados, static fn ($a) => (int) $a['rol_id'] === (int) $rol['id']), 'permiso_id')
            ));
        }
        unset($rol);

        return $this->ok([
            'roles'    => $roles,
            'permisos' => $db->table('permisos')->orderBy('modulo')->orderBy('id')->get()->getResultArray(),
        ]);
    }

    public function create(): ResponseInterface
    {
        return $this->guardar(null);
    }

    public function update(int $id): ResponseInterface
    {
        return $this->guardar($id);
    }

    private function guardar(?int $id): ResponseInterface
    {
        $db     = db_connect();
        $actual = null;
        if ($id !== null) {
            $actual = $db->table('roles')->where('id', $id)->get()->getRowArray();
            if ($actual === null) {
                return $this->error('El rol no existe.', 404);
            }
        }

        $entrada = $this->entrada();
        $datos   = [
            'id'          => $id ?? '',
            'clave'       => strtolower(trim((string) ($entrada['clave'] ?? ($actual['clave'] ?? '')))),
            'nombre'      => trim((string) ($entrada['nombre'] ?? '')),
            'descripcion' => trim((string) ($entrada['descripcion'] ?? '')),
            'perfil'      => (string) ($entrada['perfil'] ?? ''),
        ];

        if ($r = $this->validarDatos($datos, [
            'id'          => 'permit_empty|is_natural_no_zero',
            'clave'       => 'required|alpha_dash|max_length[40]|is_unique[roles.clave,id,{id}]',
            'nombre'      => 'required|max_length[80]',
            'descripcion' => 'permit_empty|max_length[255]',
            'perfil'      => 'required|in_list[reportante,atencion,admin]',
        ], ['clave' => ['is_unique' => 'Ya existe un rol con esa clave.']])) {
            return $r;
        }

        $permisos = array_values(array_unique(array_filter(array_map('intval', (array) ($entrada['permisos'] ?? [])))));
        $validos  = $permisos === [] ? [] : array_map('intval', array_column(
            $db->table('permisos')->select('id')->whereIn('id', $permisos)->get()->getResultArray(),
            'id'
        ));
        if (count($validos) !== count($permisos)) {
            return $this->error('Hay permisos que no existen.', 422, ['permisos' => 'Permisos no válidos.']);
        }

        if ($actual !== null && (int) $actual['es_sistema'] === 1) {
            if ($datos['clave'] !== $actual['clave'] || $datos['perfil'] !== $actual['perfil']) {
                return $this->error('Es un rol del sistema: no puede cambiar su clave ni su perfil.', 409);
            }
        }

        // Protección: el rol del usuario actual debe conservar la gestión de roles.
        $gestionRoles = (int) ($db->table('permisos')->select('id')->where('clave', 'roles.gestionar')->get()->getRowArray()['id'] ?? 0);
        if ($id !== null && $id === (int) $this->auth()->usuario()['rol_id'] && ! in_array($gestionRoles, $validos, true)) {
            return $this->error('No puede quitar a su propio rol el permiso «Gestionar roles y permisos».', 409);
        }

        $ahora = date('Y-m-d H:i:s');
        $db->transBegin();
        try {
            $fila = [
                'clave'       => $datos['clave'],
                'nombre'      => $datos['nombre'],
                'descripcion' => $datos['descripcion'] !== '' ? $datos['descripcion'] : null,
                'perfil'      => $datos['perfil'],
                'updated_at'  => $ahora,
            ];
            if ($id === null) {
                $db->table('roles')->insert($fila + ['es_sistema' => 0, 'created_at' => $ahora]);
                $id = (int) $db->insertID();
            } else {
                $db->table('roles')->where('id', $id)->update($fila);
            }

            $db->table('rol_permiso')->where('rol_id', $id)->delete();
            if ($validos !== []) {
                $db->table('rol_permiso')->insertBatch(array_map(static fn ($p) => ['rol_id' => $id, 'permiso_id' => $p], $validos));
            }
            $db->transCommit();
        } catch (\Throwable $e) {
            $db->transRollback();
            log_message('error', '[Roles] ' . $e->getMessage());

            return $this->error('No se pudo guardar el rol.', 500);
        }

        return $this->ok(['id' => $id], $actual === null ? 'Rol creado.' : 'Rol actualizado.', $actual === null ? 201 : 200);
    }

    public function delete(int $id): ResponseInterface
    {
        $db  = db_connect();
        $rol = $db->table('roles')->where('id', $id)->get()->getRowArray();
        if ($rol === null) {
            return $this->error('El rol no existe.', 404);
        }
        if ((int) $rol['es_sistema'] === 1) {
            return $this->error('Los roles del sistema no se eliminan.', 409);
        }
        $usuarios = $db->table('usuarios')->where('rol_id', $id)->countAllResults();
        if ($usuarios > 0) {
            return $this->error("El rol tiene {$usuarios} usuario(s). Cámbielos de rol antes de eliminarlo.", 409);
        }

        $db->table('roles')->where('id', $id)->delete();

        return $this->ok(null, 'Rol eliminado.');
    }
}
