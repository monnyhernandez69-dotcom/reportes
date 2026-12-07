<?php

namespace App\Models;

use CodeIgniter\Model;

class UsuarioModel extends Model
{
    protected $table          = 'usuarios';
    protected $primaryKey     = 'id';
    protected $returnType     = 'array';
    protected $useTimestamps  = true;
    protected $allowedFields  = ['rol_id', 'nombre', 'apellidos', 'email', 'password_hash', 'tipo', 'matricula', 'telefono', 'activo', 'ultimo_acceso'];
}
