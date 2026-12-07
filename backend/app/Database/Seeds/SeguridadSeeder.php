<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

/**
 * Permisos y roles del sistema con su matriz inicial.
 */
class SeguridadSeeder extends Seeder
{
    public const PERMISOS = [
        // clave, nombre, módulo
        ['reportes.crear',            'Registrar reportes',                         'Reportes'],
        ['reportes.ver_propios',      'Consultar sus propios reportes',             'Reportes'],
        ['reportes.comentar',         'Comentar y adjuntar evidencias',             'Reportes'],
        ['reportes.ver_asignados',    'Consultar reportes asignados',               'Atención'],
        ['seguimientos.registrar',    'Registrar acciones de seguimiento',          'Atención'],
        ['reportes.cambiar_estado',   'Cambiar el estado de reportes',              'Atención'],
        ['reportes.cambiar_prioridad', 'Cambiar la prioridad de reportes',          'Atención'],
        ['reportes.ver_todos',        'Consultar todos los reportes',               'Administración'],
        ['reportes.asignar',          'Asignar responsables',                       'Administración'],
        ['dashboard.ver',             'Ver el dashboard',                           'Administración'],
        ['informes.ver',              'Generar y exportar informes',                'Administración'],
        ['usuarios.gestionar',        'Gestionar usuarios',                         'Administración'],
        ['roles.gestionar',           'Gestionar roles y permisos',                 'Administración'],
        ['catalogos.gestionar',       'Gestionar catálogos',                        'Administración'],
    ];

    public function run(): void
    {
        $ahora = date('Y-m-d H:i:s');

        foreach (self::PERMISOS as [$clave, $nombre, $modulo]) {
            $this->db->table('permisos')->insert(['clave' => $clave, 'nombre' => $nombre, 'modulo' => $modulo]);
        }
        $ids = array_column($this->db->table('permisos')->get()->getResultArray(), 'id', 'clave');

        $roles = [
            [
                'clave' => 'admin', 'nombre' => 'Administrador', 'perfil' => 'admin',
                'descripcion' => 'Administra reportes, usuarios, roles, catálogos e informes.',
                'permisos' => [
                    'reportes.ver_todos', 'reportes.asignar', 'reportes.comentar', 'reportes.cambiar_estado',
                    'reportes.cambiar_prioridad', 'dashboard.ver', 'informes.ver', 'usuarios.gestionar',
                    'roles.gestionar', 'catalogos.gestionar',
                ],
            ],
            [
                'clave' => 'atencion', 'nombre' => 'Personal de atención', 'perfil' => 'atencion',
                'descripcion' => 'Técnicos y personal que atiende los reportes asignados.',
                'permisos' => ['reportes.ver_asignados', 'reportes.comentar', 'seguimientos.registrar', 'reportes.cambiar_estado', 'reportes.cambiar_prioridad'],
            ],
            [
                'clave' => 'reportante', 'nombre' => 'Usuario reportante', 'perfil' => 'reportante',
                'descripcion' => 'Alumnos, docentes y trabajadores que reportan fallas.',
                'permisos' => ['reportes.crear', 'reportes.ver_propios', 'reportes.comentar'],
            ],
        ];

        foreach ($roles as $rol) {
            $this->db->table('roles')->insert([
                'clave'       => $rol['clave'],
                'nombre'      => $rol['nombre'],
                'descripcion' => $rol['descripcion'],
                'perfil'      => $rol['perfil'],
                'es_sistema'  => 1,
                'created_at'  => $ahora,
                'updated_at'  => $ahora,
            ]);
            $rolId = $this->db->insertID();

            $this->db->table('rol_permiso')->insertBatch(array_map(
                static fn ($clave) => ['rol_id' => $rolId, 'permiso_id' => $ids[$clave]],
                $rol['permisos']
            ));
        }
    }
}
