<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

/**
 * Catálogos iniciales: edificios con sus áreas, categorías, prioridades y estados.
 */
class CatalogosSeeder extends Seeder
{
    public function run(): void
    {
        $ahora = date('Y-m-d H:i:s');
        $ts    = ['created_at' => $ahora, 'updated_at' => $ahora];

        $edificios = [
            ['A', 'Edificio A - Aulas', 'Aulas de licenciatura', ['Aula A-101', 'Aula A-102', 'Aula A-201', 'Sanitarios planta baja']],
            ['B', 'Edificio B - Laboratorios', 'Laboratorios de cómputo y ciencias', ['Laboratorio de Cómputo 1', 'Laboratorio de Cómputo 2', 'Laboratorio de Redes', 'Laboratorio de Química']],
            ['C', 'Edificio C - Administración', 'Oficinas administrativas', ['Servicios Escolares', 'Dirección', 'Recursos Humanos', 'Sala de juntas']],
            ['BIB', 'Biblioteca', 'Biblioteca central', ['Sala de lectura', 'Cubículos de estudio', 'Mostrador de préstamo']],
            ['CAF', 'Cafetería', 'Cafetería y áreas comunes', ['Comedor', 'Cocina']],
        ];

        foreach ($edificios as [$clave, $nombre, $descripcion, $areas]) {
            $this->db->table('edificios')->insert(['clave' => $clave, 'nombre' => $nombre, 'descripcion' => $descripcion, 'activo' => 1] + $ts);
            $edificioId = $this->db->insertID();
            foreach ($areas as $area) {
                $this->db->table('areas')->insert(['edificio_id' => $edificioId, 'nombre' => $area, 'activo' => 1] + $ts);
            }
        }

        $categorias = [
            ['Equipo de cómputo', 'Computadoras, monitores, teclados e impresoras'],
            ['Red e internet', 'Conexión inalámbrica, cableado y acceso a internet'],
            ['Eléctrico', 'Contactos, iluminación y tableros'],
            ['Plomería', 'Fugas, sanitarios y lavabos'],
            ['Mobiliario', 'Sillas, mesas, pizarrones y puertas'],
            ['Climatización', 'Aire acondicionado y ventilación'],
            ['Audiovisual', 'Proyectores, pantallas y bocinas'],
            // Sin reportes asociados: sirve para demostrar la eliminación en el CRUD.
            ['Jardinería', 'Áreas verdes y poda (sin reportes: puede eliminarse)'],
        ];
        foreach ($categorias as [$nombre, $descripcion]) {
            $this->db->table('categorias')->insert(['nombre' => $nombre, 'descripcion' => $descripcion, 'activo' => 1] + $ts);
        }

        $prioridades = [
            ['Baja', 1, 'secondary'],
            ['Media', 2, 'info'],
            ['Alta', 3, 'warning'],
            ['Urgente', 4, 'danger'],
        ];
        foreach ($prioridades as [$nombre, $nivel, $color]) {
            $this->db->table('prioridades')->insert(['nombre' => $nombre, 'nivel' => $nivel, 'color' => $color, 'activo' => 1] + $ts);
        }

        $estados = [
            // clave, nombre, color, orden, es_final, uso_atencion
            ['pendiente',   'Pendiente',   'secondary', 1, 0, 0],
            ['asignado',    'Asignado',    'info',      2, 0, 0],
            ['en_proceso',  'En proceso',  'primary',   3, 0, 1],
            ['en_espera',   'En espera',   'warning',   4, 0, 1],
            ['solucionado', 'Solucionado', 'success',   5, 1, 1],
            ['cancelado',   'Cancelado',   'danger',    6, 1, 0],
        ];
        foreach ($estados as [$clave, $nombre, $color, $orden, $final, $atencion]) {
            $this->db->table('estados')->insert([
                'clave' => $clave, 'nombre' => $nombre, 'color' => $color, 'orden' => $orden,
                'es_final' => $final, 'uso_atencion' => $atencion, 'activo' => 1,
            ] + $ts);
        }
    }
}
