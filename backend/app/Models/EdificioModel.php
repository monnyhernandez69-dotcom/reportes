<?php

namespace App\Models;

use CodeIgniter\Model;

class EdificioModel extends Model
{
    protected $table          = 'edificios';
    protected $primaryKey     = 'id';
    protected $returnType     = 'array';
    protected $useTimestamps  = true;
    protected $allowedFields  = ['clave', 'nombre', 'descripcion', 'activo'];
}
