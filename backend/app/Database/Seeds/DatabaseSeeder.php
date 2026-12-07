<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

/**
 * Datos iniciales completos: php spark db:seed DatabaseSeeder
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(SeguridadSeeder::class);
        $this->call(CatalogosSeeder::class);
        $this->call(UsuariosDemoSeeder::class);
        $this->call(ReportesDemoSeeder::class);
    }
}
