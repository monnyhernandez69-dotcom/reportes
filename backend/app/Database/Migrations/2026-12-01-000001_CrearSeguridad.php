<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * Tablas de seguridad: roles, permisos, rol_permiso y usuarios.
 */
class CrearSeguridad extends Migration
{
    private array $tablaInnoDB = ['ENGINE' => 'InnoDB', 'DEFAULT CHARSET' => 'utf8mb4', 'COLLATE' => 'utf8mb4_general_ci'];

    public function up(): void
    {
        // ---------------- roles ----------------
        $this->forge->addField([
            'id'          => ['type' => 'INT', 'unsigned' => true, 'auto_increment' => true],
            'clave'       => ['type' => 'VARCHAR', 'constraint' => 40],
            'nombre'      => ['type' => 'VARCHAR', 'constraint' => 80],
            'descripcion' => ['type' => 'VARCHAR', 'constraint' => 255, 'null' => true],
            'perfil'      => ['type' => 'ENUM', 'constraint' => ['reportante', 'atencion', 'admin'], 'default' => 'reportante'],
            'es_sistema'  => ['type' => 'TINYINT', 'constraint' => 1, 'default' => 0],
            'created_at'  => ['type' => 'DATETIME', 'null' => true],
            'updated_at'  => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addPrimaryKey('id');
        $this->forge->addUniqueKey('clave');
        $this->forge->createTable('roles', true, $this->tablaInnoDB);

        // ---------------- permisos ----------------
        $this->forge->addField([
            'id'          => ['type' => 'INT', 'unsigned' => true, 'auto_increment' => true],
            'clave'       => ['type' => 'VARCHAR', 'constraint' => 60],
            'nombre'      => ['type' => 'VARCHAR', 'constraint' => 120],
            'modulo'      => ['type' => 'VARCHAR', 'constraint' => 40],
            'descripcion' => ['type' => 'VARCHAR', 'constraint' => 255, 'null' => true],
        ]);
        $this->forge->addPrimaryKey('id');
        $this->forge->addUniqueKey('clave');
        $this->forge->createTable('permisos', true, $this->tablaInnoDB);

        // ---------------- rol_permiso ----------------
        $this->forge->addField([
            'rol_id'     => ['type' => 'INT', 'unsigned' => true],
            'permiso_id' => ['type' => 'INT', 'unsigned' => true],
        ]);
        $this->forge->addPrimaryKey(['rol_id', 'permiso_id']);
        $this->forge->addForeignKey('rol_id', 'roles', 'id', 'CASCADE', 'CASCADE', 'fk_rol_permiso_rol');
        $this->forge->addForeignKey('permiso_id', 'permisos', 'id', 'CASCADE', 'CASCADE', 'fk_rol_permiso_permiso');
        $this->forge->createTable('rol_permiso', true, $this->tablaInnoDB);

        // ---------------- usuarios ----------------
        $this->forge->addField([
            'id'            => ['type' => 'INT', 'unsigned' => true, 'auto_increment' => true],
            'rol_id'        => ['type' => 'INT', 'unsigned' => true],
            'nombre'        => ['type' => 'VARCHAR', 'constraint' => 80],
            'apellidos'     => ['type' => 'VARCHAR', 'constraint' => 120],
            'email'         => ['type' => 'VARCHAR', 'constraint' => 150],
            'password_hash' => ['type' => 'VARCHAR', 'constraint' => 255],
            'tipo'          => ['type' => 'ENUM', 'constraint' => ['alumno', 'docente', 'trabajador', 'personal'], 'default' => 'alumno'],
            'matricula'     => ['type' => 'VARCHAR', 'constraint' => 30, 'null' => true],
            'telefono'      => ['type' => 'VARCHAR', 'constraint' => 20, 'null' => true],
            'activo'        => ['type' => 'TINYINT', 'constraint' => 1, 'default' => 1],
            'ultimo_acceso' => ['type' => 'DATETIME', 'null' => true],
            'created_at'    => ['type' => 'DATETIME', 'null' => true],
            'updated_at'    => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addPrimaryKey('id');
        $this->forge->addUniqueKey('email');
        $this->forge->addKey('rol_id');
        $this->forge->addForeignKey('rol_id', 'roles', 'id', 'CASCADE', 'RESTRICT', 'fk_usuarios_rol');
        $this->forge->createTable('usuarios', true, $this->tablaInnoDB);
    }

    public function down(): void
    {
        $this->forge->dropTable('usuarios', true);
        $this->forge->dropTable('rol_permiso', true);
        $this->forge->dropTable('permisos', true);
        $this->forge->dropTable('roles', true);
    }
}
