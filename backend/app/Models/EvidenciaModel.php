<?php

namespace App\Models;

use CodeIgniter\Model;

class EvidenciaModel extends Model
{
    protected $table          = 'evidencias';
    protected $primaryKey     = 'id';
    protected $returnType     = 'array';
    protected $useTimestamps  = false;
    protected $allowedFields  = ['reporte_id', 'usuario_id', 'comentario_id', 'seguimiento_id', 'nombre_original', 'archivo', 'mime', 'tamano', 'created_at'];
}
