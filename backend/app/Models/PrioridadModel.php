<?php

namespace App\Models;

use CodeIgniter\Model;

class PrioridadModel extends Model
{
    protected $table          = 'prioridades';
    protected $primaryKey     = 'id';
    protected $returnType     = 'array';
    protected $useTimestamps  = true;
    protected $allowedFields  = ['nombre', 'nivel', 'color', 'activo'];
}
