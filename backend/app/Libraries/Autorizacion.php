<?php

namespace App\Libraries;

use Config\Database;

/**
 * Contexto de seguridad de la solicitud actual.
 *
 * El filtro "auth" lo carga en cada solicitud desde la base de datos, de modo que
 * una cuenta desactivada o un permiso retirado surten efecto de inmediato.
 */
class Autorizacion
{
    private ?array $usuario = null;

    /** @var list<string> */
    private array $permisos = [];

    /**
     * Carga el usuario activo y sus permisos. Devuelve false si no existe o está inactivo.
     */
    public function cargar(int $usuarioId): bool
    {
        $db = Database::connect();

        $usuario = $db->table('usuarios u')
            ->select('u.id, u.nombre, u.apellidos, u.email, u.tipo, u.matricula, u.telefono, u.activo, u.rol_id, r.clave AS rol_clave, r.nombre AS rol, r.perfil')
            ->join('roles r', 'r.id = u.rol_id')
            ->where('u.id', $usuarioId)
            ->where('u.activo', 1)
            ->get()->getRowArray();

        if ($usuario === null) {
            $this->usuario  = null;
            $this->permisos = [];

            return false;
        }

        $this->usuario  = $usuario;
        $this->permisos = array_column(
            $db->table('rol_permiso rp')
                ->select('p.clave')
                ->join('permisos p', 'p.id = rp.permiso_id')
                ->where('rp.rol_id', $usuario['rol_id'])
                ->get()->getResultArray(),
            'clave'
        );

        return true;
    }

    public function usuario(): ?array
    {
        return $this->usuario;
    }

    public function id(): ?int
    {
        return $this->usuario !== null ? (int) $this->usuario['id'] : null;
    }

    /** @return list<string> */
    public function permisos(): array
    {
        return $this->permisos;
    }

    /**
     * true si el usuario tiene al menos uno de los permisos indicados.
     */
    public function puede(string ...$claves): bool
    {
        foreach ($claves as $clave) {
            if (in_array($clave, $this->permisos, true)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Datos públicos del usuario para el frontend.
     */
    public function perfilPublico(): array
    {
        $u = $this->usuario ?? [];

        return [
            'id'        => (int) ($u['id'] ?? 0),
            'nombre'    => $u['nombre'] ?? '',
            'apellidos' => $u['apellidos'] ?? '',
            'email'     => $u['email'] ?? '',
            'tipo'      => $u['tipo'] ?? '',
            'matricula' => $u['matricula'] ?? null,
            'rol'       => $u['rol'] ?? '',
            'rol_clave' => $u['rol_clave'] ?? '',
            'perfil'    => $u['perfil'] ?? '',
            'permisos'  => $this->permisos,
        ];
    }
}
