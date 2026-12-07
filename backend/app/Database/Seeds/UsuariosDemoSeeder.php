<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

/**
 * Cuentas de demostración locales para los tres perfiles.
 * Las contraseñas se toman del .env (DEMO_PASSWORD_*) y se guardan con password_hash().
 */
class UsuariosDemoSeeder extends Seeder
{
    public function run(): void
    {
        $ahora = date('Y-m-d H:i:s');
        $roles = array_column($this->db->table('roles')->get()->getResultArray(), 'id', 'clave');

        $claves = [
            'admin'      => (string) env('DEMO_PASSWORD_ADMIN', 'Admin2026!'),
            'atencion'   => (string) env('DEMO_PASSWORD_ATENCION', 'Tecnico2026!'),
            'reportante' => (string) env('DEMO_PASSWORD_REPORTANTE', 'Usuario2026!'),
        ];
        $hashes = array_map(static fn ($p) => password_hash($p, PASSWORD_DEFAULT), $claves);

        $usuarios = [
            // rol, nombre, apellidos, email, tipo, matrícula
            ['admin',      'Mariana',   'López Herrera',  'admin@demo.local',      'personal',   'ADM-001'],
            ['atencion',   'Carlos',    'Méndez Ruiz',    'tecnico@demo.local',    'personal',   'TEC-001'],
            ['atencion',   'Laura',     'Ortiz Salas',    'tecnico2@demo.local',   'personal',   'TEC-002'],
            ['reportante', 'Ana',       'Torres Vega',    'alumno@demo.local',     'alumno',     '22310045'],
            ['reportante', 'Roberto',   'García Peña',    'docente@demo.local',    'docente',    'DOC-118'],
            ['reportante', 'Sofía',     'Ramírez Cruz',   'trabajador@demo.local', 'trabajador', 'TRA-052'],
        ];

        foreach ($usuarios as [$rol, $nombre, $apellidos, $email, $tipo, $matricula]) {
            $this->db->table('usuarios')->insert([
                'rol_id'        => $roles[$rol],
                'nombre'        => $nombre,
                'apellidos'     => $apellidos,
                'email'         => $email,
                'password_hash' => $hashes[$rol],
                'tipo'          => $tipo,
                'matricula'     => $matricula,
                'activo'        => 1,
                'created_at'    => $ahora,
                'updated_at'    => $ahora,
            ]);
        }
    }
}
