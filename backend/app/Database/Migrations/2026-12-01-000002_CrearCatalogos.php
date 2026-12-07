<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * Catálogos: edificios, áreas, categorías, prioridades y estados.
 */
class CrearCatalogos extends Migration
{
    private array $tablaInnoDB = ['ENGINE' => 'InnoDB', 'DEFAULT CHARSET' => 'utf8mb4', 'COLLATE' => 'utf8mb4_general_ci'];

    private function camposBase(): array
    {
        return [
            'activo'     => ['type' => 'TINYINT', 'constraint' => 1, 'default' => 1],
            'created_at' => ['type' => 'DATETIME', 'null' => true],
            'updated_at' => ['type' => 'DATETIME', 'null' => true],
        ];
    }

    public function up(): void
    {
        // ---------------- edificios ----------------
        $this->forge->addField([
            'id'          => ['type' => 'INT', 'unsigned' => true, 'auto_increment' => true],
            'clave'       => ['type' => 'VARCHAR', 'constraint' => 20],
            'nombre'      => ['type' => 'VARCHAR', 'constraint' => 100],
            'descripcion' => ['type' => 'VARCHAR', 'constraint' => 255, 'null' => true],
        ] + $this->camposBase());
        $this->forge->addPrimaryKey('id');
        $this->forge->addUniqueKey('clave');
        $this->forge->createTable('edificios', true, $this->tablaInnoDB);

        // ---------------- areas ----------------
        // La clave única (id, edificio_id) permite que reportes use una FK compuesta
        // y que la base de datos también garantice que el área pertenece al edificio.
        $this->forge->addField([
            'id'          => ['type' => 'INT', 'unsigned' => true, 'auto_increment' => true],
            'edificio_id' => ['type' => 'INT', 'unsigned' => true],
            'nombre'      => ['type' => 'VARCHAR', 'constraint' => 100],
            'descripcion' => ['type' => 'VARCHAR', 'constraint' => 255, 'null' => true],
        ] + $this->camposBase());
        $this->forge->addPrimaryKey('id');
        $this->forge->addUniqueKey(['edificio_id', 'nombre'], 'uq_areas_edificio_nombre');
        $this->forge->addUniqueKey(['id', 'edificio_id'], 'uq_areas_id_edificio');
        $this->forge->addForeignKey('edificio_id', 'edificios', 'id', 'CASCADE', 'RESTRICT', 'fk_areas_edificio');
        $this->forge->createTable('areas', true, $this->tablaInnoDB);

        // ---------------- categorias ----------------
        $this->forge->addField([
            'id'          => ['type' => 'INT', 'unsigned' => true, 'auto_increment' => true],
            'nombre'      => ['type' => 'VARCHAR', 'constraint' => 80],
            'descripcion' => ['type' => 'VARCHAR', 'constraint' => 255, 'null' => true],
        ] + $this->camposBase());
        $this->forge->addPrimaryKey('id');
        $this->forge->addUniqueKey('nombre');
        $this->forge->createTable('categorias', true, $this->tablaInnoDB);

        // ---------------- prioridades ----------------
        $this->forge->addField([
            'id'     => ['type' => 'INT', 'unsigned' => true, 'auto_increment' => true],
            'nombre' => ['type' => 'VARCHAR', 'constraint' => 40],
            'nivel'  => ['type' => 'TINYINT', 'unsigned' => true, 'default' => 1],
            'color'  => ['type' => 'VARCHAR', 'constraint' => 20, 'default' => 'secondary'],
        ] + $this->camposBase());
        $this->forge->addPrimaryKey('id');
        $this->forge->addUniqueKey('nombre');
        $this->forge->createTable('prioridades', true, $this->tablaInnoDB);

        // ---------------- estados ----------------
        $this->forge->addField([
            'id'           => ['type' => 'INT', 'unsigned' => true, 'auto_increment' => true],
            'clave'        => ['type' => 'VARCHAR', 'constraint' => 30],
            'nombre'       => ['type' => 'VARCHAR', 'constraint' => 40],
            'color'        => ['type' => 'VARCHAR', 'constraint' => 20, 'default' => 'secondary'],
            'orden'        => ['type' => 'TINYINT', 'unsigned' => true, 'default' => 1],
            'es_final'     => ['type' => 'TINYINT', 'constraint' => 1, 'default' => 0],
            // 1 = el personal de atención puede asignar este estado
            'uso_atencion' => ['type' => 'TINYINT', 'constraint' => 1, 'default' => 0],
        ] + $this->camposBase());
        $this->forge->addPrimaryKey('id');
        $this->forge->addUniqueKey('clave');
        $this->forge->addUniqueKey('nombre');
        $this->forge->createTable('estados', true, $this->tablaInnoDB);
    }

    public function down(): void
    {
        $this->forge->dropTable('estados', true);
        $this->forge->dropTable('prioridades', true);
        $this->forge->dropTable('categorias', true);
        $this->forge->dropTable('areas', true);
        $this->forge->dropTable('edificios', true);
    }
}
