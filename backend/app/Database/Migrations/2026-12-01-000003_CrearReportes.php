<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;
use CodeIgniter\Database\RawSql;

/**
 * Operación: reportes, asignaciones, comentarios, seguimientos,
 * evidencias e historial de estados.
 *
 * Las claves foráneas hacia catálogos y usuarios usan ON DELETE RESTRICT para
 * conservar el historial: un registro vinculado no puede eliminarse.
 */
class CrearReportes extends Migration
{
    private array $tablaInnoDB = ['ENGINE' => 'InnoDB', 'DEFAULT CHARSET' => 'utf8mb4', 'COLLATE' => 'utf8mb4_general_ci'];

    private function id(): array
    {
        return ['type' => 'INT', 'unsigned' => true, 'auto_increment' => true];
    }

    private function fk(bool $null = false): array
    {
        return ['type' => 'INT', 'unsigned' => true, 'null' => $null];
    }

    private function creado(): array
    {
        return ['type' => 'DATETIME', 'default' => new RawSql('CURRENT_TIMESTAMP')];
    }

    public function up(): void
    {
        // ---------------- reportes ----------------
        $this->forge->addField([
            'id'             => $this->id(),
            'folio'          => ['type' => 'VARCHAR', 'constraint' => 20],
            'usuario_id'     => $this->fk(),
            'edificio_id'    => $this->fk(),
            'area_id'        => $this->fk(),
            'categoria_id'   => $this->fk(),
            'prioridad_id'   => $this->fk(),
            'estado_id'      => $this->fk(),
            'titulo'         => ['type' => 'VARCHAR', 'constraint' => 150],
            'descripcion'    => ['type' => 'TEXT'],
            'fecha_solucion' => ['type' => 'DATETIME', 'null' => true],
            'created_at'     => ['type' => 'DATETIME', 'null' => true],
            'updated_at'     => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addPrimaryKey('id');
        $this->forge->addUniqueKey('folio');
        $this->forge->addKey('estado_id');
        $this->forge->addKey('created_at');
        $this->forge->addForeignKey('usuario_id', 'usuarios', 'id', 'CASCADE', 'RESTRICT', 'fk_reportes_usuario');
        $this->forge->addForeignKey('edificio_id', 'edificios', 'id', 'CASCADE', 'RESTRICT', 'fk_reportes_edificio');
        $this->forge->addForeignKey(['area_id', 'edificio_id'], 'areas', ['id', 'edificio_id'], 'CASCADE', 'RESTRICT', 'fk_reportes_area_edificio');
        $this->forge->addForeignKey('categoria_id', 'categorias', 'id', 'CASCADE', 'RESTRICT', 'fk_reportes_categoria');
        $this->forge->addForeignKey('prioridad_id', 'prioridades', 'id', 'CASCADE', 'RESTRICT', 'fk_reportes_prioridad');
        $this->forge->addForeignKey('estado_id', 'estados', 'id', 'CASCADE', 'RESTRICT', 'fk_reportes_estado');
        $this->forge->createTable('reportes', true, $this->tablaInnoDB);

        // ---------------- asignaciones ----------------
        $this->forge->addField([
            'id'           => $this->id(),
            'reporte_id'   => $this->fk(),
            'tecnico_id'   => $this->fk(),
            'asignado_por' => $this->fk(),
            'activa'       => ['type' => 'TINYINT', 'constraint' => 1, 'default' => 1],
            'notas'        => ['type' => 'VARCHAR', 'constraint' => 255, 'null' => true],
            'created_at'   => $this->creado(),
        ]);
        $this->forge->addPrimaryKey('id');
        $this->forge->addKey(['tecnico_id', 'activa']);
        $this->forge->addForeignKey('reporte_id', 'reportes', 'id', 'CASCADE', 'RESTRICT', 'fk_asignaciones_reporte');
        $this->forge->addForeignKey('tecnico_id', 'usuarios', 'id', 'CASCADE', 'RESTRICT', 'fk_asignaciones_tecnico');
        $this->forge->addForeignKey('asignado_por', 'usuarios', 'id', 'CASCADE', 'RESTRICT', 'fk_asignaciones_asignador');
        $this->forge->createTable('asignaciones', true, $this->tablaInnoDB);

        // ---------------- comentarios ----------------
        $this->forge->addField([
            'id'         => $this->id(),
            'reporte_id' => $this->fk(),
            'usuario_id' => $this->fk(),
            'comentario' => ['type' => 'TEXT'],
            'created_at' => $this->creado(),
        ]);
        $this->forge->addPrimaryKey('id');
        $this->forge->addForeignKey('reporte_id', 'reportes', 'id', 'CASCADE', 'RESTRICT', 'fk_comentarios_reporte');
        $this->forge->addForeignKey('usuario_id', 'usuarios', 'id', 'CASCADE', 'RESTRICT', 'fk_comentarios_usuario');
        $this->forge->createTable('comentarios', true, $this->tablaInnoDB);

        // ---------------- seguimientos ----------------
        $this->forge->addField([
            'id'         => $this->id(),
            'reporte_id' => $this->fk(),
            'usuario_id' => $this->fk(),
            'accion'     => ['type' => 'TEXT'],
            'minutos'    => ['type' => 'INT', 'unsigned' => true, 'null' => true],
            'created_at' => $this->creado(),
        ]);
        $this->forge->addPrimaryKey('id');
        $this->forge->addForeignKey('reporte_id', 'reportes', 'id', 'CASCADE', 'RESTRICT', 'fk_seguimientos_reporte');
        $this->forge->addForeignKey('usuario_id', 'usuarios', 'id', 'CASCADE', 'RESTRICT', 'fk_seguimientos_usuario');
        $this->forge->createTable('seguimientos', true, $this->tablaInnoDB);

        // ---------------- evidencias ----------------
        $this->forge->addField([
            'id'              => $this->id(),
            'reporte_id'      => $this->fk(),
            'usuario_id'      => $this->fk(),
            'comentario_id'   => $this->fk(true),
            'seguimiento_id'  => $this->fk(true),
            'nombre_original' => ['type' => 'VARCHAR', 'constraint' => 255],
            'archivo'         => ['type' => 'VARCHAR', 'constraint' => 100],
            'mime'            => ['type' => 'VARCHAR', 'constraint' => 100],
            'tamano'          => ['type' => 'INT', 'unsigned' => true],
            'created_at'      => $this->creado(),
        ]);
        $this->forge->addPrimaryKey('id');
        $this->forge->addUniqueKey('archivo');
        $this->forge->addForeignKey('reporte_id', 'reportes', 'id', 'CASCADE', 'RESTRICT', 'fk_evidencias_reporte');
        $this->forge->addForeignKey('usuario_id', 'usuarios', 'id', 'CASCADE', 'RESTRICT', 'fk_evidencias_usuario');
        $this->forge->addForeignKey('comentario_id', 'comentarios', 'id', 'CASCADE', 'SET NULL', 'fk_evidencias_comentario');
        $this->forge->addForeignKey('seguimiento_id', 'seguimientos', 'id', 'CASCADE', 'SET NULL', 'fk_evidencias_seguimiento');
        $this->forge->createTable('evidencias', true, $this->tablaInnoDB);

        // ---------------- historial_estados ----------------
        $this->forge->addField([
            'id'                 => $this->id(),
            'reporte_id'         => $this->fk(),
            'estado_anterior_id' => $this->fk(true),
            'estado_nuevo_id'    => $this->fk(),
            'usuario_id'         => $this->fk(),
            'comentario'         => ['type' => 'VARCHAR', 'constraint' => 255, 'null' => true],
            'created_at'         => $this->creado(),
        ]);
        $this->forge->addPrimaryKey('id');
        $this->forge->addKey(['reporte_id', 'created_at']);
        $this->forge->addForeignKey('reporte_id', 'reportes', 'id', 'CASCADE', 'RESTRICT', 'fk_historial_reporte');
        $this->forge->addForeignKey('estado_anterior_id', 'estados', 'id', 'CASCADE', 'RESTRICT', 'fk_historial_estado_anterior');
        $this->forge->addForeignKey('estado_nuevo_id', 'estados', 'id', 'CASCADE', 'RESTRICT', 'fk_historial_estado_nuevo');
        $this->forge->addForeignKey('usuario_id', 'usuarios', 'id', 'CASCADE', 'RESTRICT', 'fk_historial_usuario');
        $this->forge->createTable('historial_estados', true, $this->tablaInnoDB);
    }

    public function down(): void
    {
        foreach (['historial_estados', 'evidencias', 'seguimientos', 'comentarios', 'asignaciones', 'reportes'] as $tabla) {
            $this->forge->dropTable($tabla, true);
        }
    }
}
