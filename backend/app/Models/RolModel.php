<?php

namespace App\Models;

use CodeIgniter\Model;

class RolModel extends Model
{
    protected $table          = 'roles';
    protected $primaryKey     = 'id';
    protected $returnType     = 'array';
    protected $useTimestamps  = true;
    protected $allowedFields  = ['clave', 'nombre', 'descripcion', 'perfil', 'es_sistema'];
}
