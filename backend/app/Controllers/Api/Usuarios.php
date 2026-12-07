<?php

namespace App\Controllers\Api;

use CodeIgniter\HTTP\ResponseInterface;

/**
 * Administración de cuentas. Las cuentas no se eliminan (conservan su historial):
 * se activan o desactivan.
 */
class Usuarios extends ApiController
{
    private const CAMPOS_PUBLICOS = 'u.id, u.rol_id, u.nombre, u.apellidos, u.email, u.tipo, u.matricula, u.telefono, u.activo, u.ultimo_acceso, u.created_at, r.nombre AS rol, r.perfil';

    public function index(): ResponseInterface
    {
        $b = db_connect()->table('usuarios u')
            ->select(self::CAMPOS_PUBLICOS . ', (SELECT COUNT(*) FROM reportes x WHERE x.usuario_id = u.id) AS reportes')
            ->join('roles r', 'r.id = u.rol_id')
            ->orderBy('u.nombre');

        if ($rol = $this->entero($this->request->getGet('rol_id'))) {
            $b->where('u.rol_id', $rol);
        }

        return $this->ok($b->get()->getResultArray());
    }

    /**
     * Personal activo que puede recibir reportes (para asignar y filtrar).
     */
    public function responsables(): ResponseInterface
    {
        $filas = db_connect()->table('usuarios u')
            ->select("u.id, CONCAT(u.nombre, ' ', u.apellidos) AS nombre, u.email,
                      (SELECT COUNT(*) FROM asignaciones a JOIN reportes r ON r.id = a.reporte_id JOIN estados s ON s.id = r.estado_id
                        WHERE a.tecnico_id = u.id AND a.activa = 1 AND s.es_final = 0) AS abiertos", false)
            ->join('rol_permiso rp', 'rp.rol_id = u.rol_id')
            ->join('permisos p', 'p.id = rp.permiso_id')
            ->where('p.clave', 'reportes.ver_asignados')
            ->where('u.activo', 1)
            ->orderBy('u.nombre')
            ->get()->getResultArray();

        return $this->ok($filas);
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
        $db = db_connect();
        if ($id !== null && $db->table('usuarios')->where('id', $id)->countAllResults() === 0) {
            return $this->error('El usuario no existe.', 404);
        }

        $entrada = $this->entrada();
        $datos   = [
            'id'        => $id ?? '',
            'rol_id'    => $entrada['rol_id'] ?? null,
            'nombre'    => trim((string) ($entrada['nombre'] ?? '')),
            'apellidos' => trim((string) ($entrada['apellidos'] ?? '')),
            'email'     => strtolower(trim((string) ($entrada['email'] ?? ''))),
            'tipo'      => $entrada['tipo'] ?? null,
            'matricula' => trim((string) ($entrada['matricula'] ?? '')),
            'telefono'  => trim((string) ($entrada['telefono'] ?? '')),
            'password'  => (string) ($entrada['password'] ?? ''),
        ];

        if ($r = $this->validarDatos($datos, [
            'id'        => 'permit_empty|is_natural_no_zero',
            'rol_id'    => 'required|is_natural_no_zero|is_not_unique[roles.id]',
            'nombre'    => 'required|max_length[80]',
            'apellidos' => 'required|max_length[120]',
            'email'     => 'required|valid_email|max_length[150]|is_unique[usuarios.email,id,{id}]',
            'tipo'      => 'required|in_list[alumno,docente,trabajador,personal]',
            'matricula' => 'permit_empty|max_length[30]',
            'telefono'  => 'permit_empty|max_length[20]',
            'password'  => ($id === null ? 'required|' : 'permit_empty|') . 'min_length[8]|max_length[72]',
        ], [
            'email'    => ['is_unique' => 'Ya existe una cuenta con ese correo.'],
            'password' => ['required' => 'Escriba una contraseña.', 'min_length' => 'La contraseña debe tener al menos 8 caracteres.'],
            'rol_id'   => ['required' => 'Seleccione el rol.', 'is_not_unique' => 'El rol no existe.'],
        ])) {
            return $r;
        }

        $fila = [
            'rol_id'     => (int) $datos['rol_id'],
            'nombre'     => $datos['nombre'],
            'apellidos'  => $datos['apellidos'],
            'email'      => $datos['email'],
            'tipo'       => $datos['tipo'],
            'matricula'  => $datos['matricula'] !== '' ? $datos['matricula'] : null,
            'telefono'   => $datos['telefono'] !== '' ? $datos['telefono'] : null,
            'updated_at' => date('Y-m-d H:i:s'),
        ];
        if ($datos['password'] !== '') {
            $fila['password_hash'] = password_hash($datos['password'], PASSWORD_DEFAULT);
        }

        // Un administrador no puede quitarse a sí mismo la gestión de usuarios.
        if ($id === $this->auth()->id() && ! $this->rolTienePermiso((int) $datos['rol_id'], 'usuarios.gestionar')) {
            return $this->error('No puede cambiar su propio rol a uno sin gestión de usuarios.', 409);
        }

        if ($id === null) {
            $fila['activo']     = 1;
            $fila['created_at'] = $fila['updated_at'];
            $db->table('usuarios')->insert($fila);
            $id      = (int) $db->insertID();
            $mensaje = 'Usuario creado.';
            $codigo  = 201;
        } else {
            $db->table('usuarios')->where('id', $id)->update($fila);
            $mensaje = 'Usuario actualizado.';
            $codigo  = 200;
        }

        return $this->ok($this->buscar($id), $mensaje, $codigo);
    }

    /**
     * PATCH /api/usuarios/{id}/estado { activo: true|false }
     */
    public function estado(int $id): ResponseInterface
    {
        $db = db_connect();
        if ($db->table('usuarios')->where('id', $id)->countAllResults() === 0) {
            return $this->error('El usuario no existe.', 404);
        }

        $activo = filter_var($this->entrada()['activo'] ?? null, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if ($activo === null) {
            return $this->error('Indique si la cuenta queda activa o inactiva.', 422, ['activo' => 'Valor no válido.']);
        }

        if (! $activo && $id === $this->auth()->id()) {
            return $this->error('No puede desactivar su propia cuenta.', 409);
        }

        $db->table('usuarios')->where('id', $id)->update(['activo' => $activo ? 1 : 0, 'updated_at' => date('Y-m-d H:i:s')]);

        return $this->ok($this->buscar($id), $activo ? 'Cuenta activada.' : 'Cuenta desactivada.');
    }

    private function buscar(int $id): ?array
    {
        return db_connect()->table('usuarios u')
            ->select(self::CAMPOS_PUBLICOS)
            ->join('roles r', 'r.id = u.rol_id')
            ->where('u.id', $id)
            ->get()->getRowArray();
    }

    private function rolTienePermiso(int $rolId, string $permiso): bool
    {
        return db_connect()->table('rol_permiso rp')
            ->join('permisos p', 'p.id = rp.permiso_id')
            ->where('rp.rol_id', $rolId)
            ->where('p.clave', $permiso)
            ->countAllResults() > 0;
    }
}
