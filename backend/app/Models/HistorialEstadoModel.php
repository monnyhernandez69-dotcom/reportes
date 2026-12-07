<?php

namespace App\Models;

use CodeIgniter\Model;

class HistorialEstadoModel extends Model
{
    protected $table          = 'historial_estados';
    protected $primaryKey     = 'id';
    protected $returnType     = 'array';
    protected $useTimestamps  = false;
    protected $allowedFields  = ['reporte_id', 'estado_anterior_id', 'estado_nuevo_id', 'usuario_id', 'comentario', 'created_at'];
}
