<?php

namespace App\Models;

use CodeIgniter\Model;

class EstadoModel extends Model
{
    protected $table          = 'estados';
    protected $primaryKey     = 'id';
    protected $returnType     = 'array';
    protected $useTimestamps  = true;
    protected $allowedFields  = ['clave', 'nombre', 'color', 'orden', 'es_final', 'uso_atencion', 'activo'];
}
