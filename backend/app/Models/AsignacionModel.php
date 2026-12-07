<?php

namespace App\Models;

use CodeIgniter\Model;

class AsignacionModel extends Model
{
    protected $table          = 'asignaciones';
    protected $primaryKey     = 'id';
    protected $returnType     = 'array';
    protected $useTimestamps  = false;
    protected $allowedFields  = ['reporte_id', 'tecnico_id', 'asignado_por', 'activa', 'notas', 'created_at'];
}
