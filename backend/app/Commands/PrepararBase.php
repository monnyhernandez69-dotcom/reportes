<?php

namespace App\Commands;

use CodeIgniter\CLI\BaseCommand;
use CodeIgniter\CLI\CLI;
use Config\Database;
use Config\Services;
use Throwable;

/**
 * Prepara la base de datos al desplegar (Railway u otro servidor) sin perder datos:
 *
 *  - Base vacía (sin tablas del sistema): ejecuta las migraciones y carga los
 *    catálogos y, si SEMBRAR_DEMO=1, los usuarios y reportes de demostración.
 *  - Base ya instalada (existe la tabla migrations): solo aplica las migraciones
 *    pendientes; los registros existentes se conservan y no se vuelve a sembrar.
 *  - Tablas del sistema sin historial de migraciones (instalación con otro método)
 *    o tablas ajenas con el mismo nombre: no modifica nada y termina con error.
 *
 * Uso: php spark db:preparar
 */
class PrepararBase extends BaseCommand
{
    protected $group       = 'Database';
    protected $name        = 'db:preparar';
    protected $description = 'Instala la base si está vacía o aplica solo las migraciones pendientes.';

    /** Tablas que crean las migraciones del sistema. */
    private const TABLAS = [
        'roles', 'permisos', 'rol_permiso', 'usuarios', 'edificios', 'areas', 'categorias',
        'prioridades', 'estados', 'reportes', 'asignaciones', 'comentarios', 'seguimientos',
        'evidencias', 'historial_estados',
    ];

    public function run(array $params)
    {
        try {
            $db = Database::connect();
            $db->initialize();
        } catch (Throwable $e) {
            CLI::error('No se pudo conectar con MySQL: ' . $e->getMessage());

            return EXIT_ERROR;
        }

        $tablas  = $db->listTables(true);
        $propias = array_values(array_intersect(self::TABLAS, $tablas));
        CLI::write('Base "' . $db->getDatabase() . '": ' . count($tablas) . ' tabla(s) existentes.');

        foreach ($tablas as $tabla) {
            CLI::write(sprintf('  - %-20s %d registro(s)', $tabla, $db->table($tabla)->countAllResults()));
        }

        $migrate = Services::migrations();

        if ($propias === []) {
            CLI::write('Base sin tablas del sistema: se instala con migraciones y seeders.', 'yellow');
            $migrate->latest();
            $this->sembrar(['SeguridadSeeder', 'CatalogosSeeder']);

            if ((string) env('SEMBRAR_DEMO', '0') === '1') {
                $this->sembrar(['UsuariosDemoSeeder', 'ReportesDemoSeeder']);
            }
            CLI::write('Instalación completa.', 'green');

            return EXIT_SUCCESS;
        }

        if (! in_array('migrations', $tablas, true)) {
            CLI::error('Existen tablas del sistema (' . implode(', ', $propias) . ') sin historial de migraciones. '
                . 'No se modifica nada para no mezclar métodos de instalación.');

            return EXIT_ERROR;
        }

        CLI::write('Base ya instalada: solo se aplican migraciones pendientes (los datos se conservan).', 'yellow');
        $migrate->latest();
        CLI::write('Migraciones al día.', 'green');

        return EXIT_SUCCESS;
    }

    /** @param list<string> $seeders */
    private function sembrar(array $seeders): void
    {
        $seeder = Database::seeder();

        foreach ($seeders as $clase) {
            $seeder->call($clase);
            CLI::write('  sembrado: ' . $clase);
        }
    }
}
