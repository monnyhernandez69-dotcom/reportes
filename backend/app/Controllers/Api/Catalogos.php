<?php

namespace App\Controllers\Api;

use CodeIgniter\HTTP\ResponseInterface;

/**
 * Catálogos activos para llenar formularios y filtros (cualquier usuario autenticado).
 */
class Catalogos extends ApiController
{
    public function index(): ResponseInterface
    {
        $db = db_connect();

        return $this->ok([
            'edificios'   => $db->table('edificios')->select('id, clave, nombre')->where('activo', 1)->orderBy('nombre')->get()->getResultArray(),
            'categorias'  => $db->table('categorias')->select('id, nombre, descripcion')->where('activo', 1)->orderBy('nombre')->get()->getResultArray(),
            'prioridades' => $db->table('prioridades')->select('id, nombre, nivel, color')->where('activo', 1)->orderBy('nivel')->get()->getResultArray(),
            'estados'     => $db->table('estados')->select('id, clave, nombre, color, orden, es_final, uso_atencion')->where('activo', 1)->orderBy('orden')->get()->getResultArray(),
        ]);
    }

    /**
     * Áreas activas de un edificio (carga dependiente en el formulario).
     */
    public function areas(int $edificioId): ResponseInterface
    {
        $areas = db_connect()->table('areas')
            ->select('id, nombre')
            ->where('edificio_id', $edificioId)
            ->where('activo', 1)
            ->orderBy('nombre')
            ->get()->getResultArray();

        return $this->ok($areas);
    }
}
