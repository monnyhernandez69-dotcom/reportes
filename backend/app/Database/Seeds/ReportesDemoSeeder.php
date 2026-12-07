<?php

namespace App\Database\Seeds;

use App\Models\ReporteModel;
use CodeIgniter\Database\Seeder;

/**
 * Reportes de ejemplo con historial coherente para que el dashboard y los
 * informes muestren datos. No usa la categoría «Jardinería» (demostración de borrado).
 */
class ReportesDemoSeeder extends Seeder
{
    public function run(): void
    {
        $id = fn (string $tabla, string $campo, string $valor): int => (int) $this->db->table($tabla)->select('id')->where($campo, $valor)->get()->getRowArray()['id'];

        $estados = array_column($this->db->table('estados')->get()->getResultArray(), 'id', 'clave');
        $admin   = $id('usuarios', 'email', 'admin@demo.local');

        $casos = [
            // título, descripción, edificio, área, categoría, prioridad, reportante, días atrás, ruta de estados, técnico, acción final
            ['Proyector no enciende', 'El proyector del aula no enciende; el foco indicador parpadea en rojo.', 'A', 'Aula A-101', 'Audiovisual', 'Alta', 'docente@demo.local', 150, ['asignado', 'en_proceso', 'solucionado'], 'tecnico@demo.local', 'Se reemplazó la lámpara del proyector.'],
            ['Fuga en lavabo', 'El lavabo del sanitario de hombres tiene una fuga constante.', 'A', 'Sanitarios planta baja', 'Plomería', 'Media', 'trabajador@demo.local', 132, ['asignado', 'en_proceso', 'solucionado'], 'tecnico2@demo.local', 'Se cambió el empaque de la llave.'],
            ['Sin internet en laboratorio', 'Ninguna computadora del laboratorio tiene acceso a internet.', 'B', 'Laboratorio de Redes', 'Red e internet', 'Urgente', 'alumno@demo.local', 118, ['asignado', 'en_proceso', 'solucionado'], 'tecnico@demo.local', 'Se reinició el switch y se reemplazó un cable de enlace.'],
            ['Contacto eléctrico quemado', 'El contacto junto al escritorio del docente está quemado.', 'B', 'Laboratorio de Química', 'Eléctrico', 'Alta', 'docente@demo.local', 95, ['asignado', 'en_proceso', 'solucionado'], 'tecnico2@demo.local', 'Se sustituyó el contacto y se revisó el circuito.'],
            ['Silla rota en sala de lectura', 'Una silla tiene la pata rota y es peligrosa.', 'BIB', 'Sala de lectura', 'Mobiliario', 'Baja', 'alumno@demo.local', 80, ['asignado', 'solucionado'], 'tecnico2@demo.local', 'Se retiró la silla y se repuso con una nueva.'],
            ['Aire acondicionado gotea', 'El equipo de aire acondicionado gotea sobre el escritorio.', 'C', 'Servicios Escolares', 'Climatización', 'Media', 'trabajador@demo.local', 61, ['asignado', 'en_proceso', 'en_espera'], 'tecnico@demo.local', 'Se solicitó refacción de la bomba de condensados.'],
            ['Impresora atasca papel', 'La impresora de la oficina atasca cada hoja.', 'C', 'Recursos Humanos', 'Equipo de cómputo', 'Media', 'trabajador@demo.local', 45, ['asignado', 'en_proceso', 'solucionado'], 'tecnico@demo.local', 'Se limpiaron los rodillos y se ajustó la bandeja.'],
            ['Wi-Fi intermitente', 'La red inalámbrica se desconecta cada pocos minutos.', 'BIB', 'Cubículos de estudio', 'Red e internet', 'Alta', 'alumno@demo.local', 30, ['asignado', 'en_proceso'], 'tecnico@demo.local', 'Se revisa la ubicación del punto de acceso.'],
            ['Lámpara fundida', 'Dos lámparas del pasillo frente al aula están fundidas.', 'A', 'Aula A-201', 'Eléctrico', 'Baja', 'docente@demo.local', 21, ['asignado'], 'tecnico2@demo.local', null],
            ['Reporte duplicado de proyector', 'Mismo problema del proyector ya reportado.', 'A', 'Aula A-101', 'Audiovisual', 'Baja', 'docente@demo.local', 19, ['cancelado'], null, null],
            ['Monitor sin señal', 'El monitor del equipo 14 no muestra imagen.', 'B', 'Laboratorio de Cómputo 1', 'Equipo de cómputo', 'Media', 'alumno@demo.local', 12, ['asignado', 'en_proceso', 'solucionado'], 'tecnico@demo.local', 'Se reemplazó el cable VGA dañado.'],
            ['Puerta no cierra', 'La puerta de la sala de juntas no cierra correctamente.', 'C', 'Sala de juntas', 'Mobiliario', 'Baja', 'trabajador@demo.local', 6, [], null, null],
            ['Fuga de gas en cocina', 'Se percibe olor a gas cerca de la estufa.', 'CAF', 'Cocina', 'Plomería', 'Urgente', 'trabajador@demo.local', 3, ['asignado', 'en_proceso'], 'tecnico2@demo.local', 'Se cerró la llave general y se revisan conexiones.'],
            ['Teclado con teclas faltantes', 'El teclado del equipo 7 no tiene varias teclas.', 'B', 'Laboratorio de Cómputo 2', 'Equipo de cómputo', 'Baja', 'alumno@demo.local', 1, [], null, null],
        ];

        foreach ($casos as [$titulo, $descripcion, $edificio, $area, $categoria, $prioridad, $reportante, $dias, $ruta, $tecnico, $accion]) {
            $edificioId = $id('edificios', 'clave', $edificio);
            $areaId     = (int) $this->db->table('areas')->where('edificio_id', $edificioId)->where('nombre', $area)->get()->getRowArray()['id'];
            $usuarioId  = $id('usuarios', 'email', $reportante);
            $momento    = strtotime("-{$dias} days 09:15");
            $fecha      = static fn (int $t): string => date('Y-m-d H:i:s', $t);

            $this->db->table('reportes')->insert([
                'folio'        => 'TMP-' . bin2hex(random_bytes(8)),
                'usuario_id'   => $usuarioId,
                'edificio_id'  => $edificioId,
                'area_id'      => $areaId,
                'categoria_id' => $id('categorias', 'nombre', $categoria),
                'prioridad_id' => $id('prioridades', 'nombre', $prioridad),
                'estado_id'    => $estados['pendiente'],
                'titulo'       => $titulo,
                'descripcion'  => $descripcion,
                'created_at'   => $fecha($momento),
                'updated_at'   => $fecha($momento),
            ]);
            $reporteId = (int) $this->db->insertID();
            $this->db->table('reportes')->where('id', $reporteId)->update(['folio' => ReporteModel::generarFolio($reporteId, $fecha($momento))]);
            $this->db->table('historial_estados')->insert([
                'reporte_id' => $reporteId, 'estado_anterior_id' => null, 'estado_nuevo_id' => $estados['pendiente'],
                'usuario_id' => $usuarioId, 'comentario' => 'Reporte registrado.', 'created_at' => $fecha($momento),
            ]);

            $tecnicoId = $tecnico !== null ? $id('usuarios', 'email', $tecnico) : null;
            $anterior  = $estados['pendiente'];
            $solucion  = null;

            foreach ($ruta as $paso => $clave) {
                $momento += 3600 * (3 + $paso * 5);
                $autor    = in_array($clave, ['asignado', 'cancelado'], true) ? $admin : $tecnicoId;
                $nota     = match ($clave) {
                    'asignado'    => 'Asignado al personal de atención.',
                    'en_proceso'  => 'Se inició la revisión en sitio.',
                    'en_espera'   => $accion,
                    'solucionado' => $accion,
                    'cancelado'   => 'Reporte duplicado.',
                    default       => null,
                };

                if ($clave === 'asignado') {
                    $this->db->table('asignaciones')->insert([
                        'reporte_id' => $reporteId, 'tecnico_id' => $tecnicoId, 'asignado_por' => $admin,
                        'activa' => 1, 'notas' => null, 'created_at' => $fecha($momento),
                    ]);
                }
                if (in_array($clave, ['en_proceso', 'en_espera', 'solucionado'], true)) {
                    $this->db->table('seguimientos')->insert([
                        'reporte_id' => $reporteId, 'usuario_id' => $tecnicoId, 'accion' => $nota,
                        'minutos' => 30 + 15 * $paso, 'created_at' => $fecha($momento),
                    ]);
                }

                $this->db->table('historial_estados')->insert([
                    'reporte_id' => $reporteId, 'estado_anterior_id' => $anterior, 'estado_nuevo_id' => $estados[$clave],
                    'usuario_id' => $autor, 'comentario' => $nota, 'created_at' => $fecha($momento),
                ]);
                $anterior = $estados[$clave];
                $solucion = $clave === 'solucionado' ? $fecha($momento) : null;
            }

            $this->db->table('reportes')->where('id', $reporteId)->update([
                'estado_id' => $anterior, 'fecha_solucion' => $solucion, 'updated_at' => $fecha($momento),
            ]);
        }

        // Un comentario de ejemplo del reportante
        $this->db->table('comentarios')->insert([
            'reporte_id' => 8,
            'usuario_id' => $id('usuarios', 'email', 'alumno@demo.local'),
            'comentario' => 'La falla es más frecuente por la tarde.',
            'created_at' => date('Y-m-d H:i:s', strtotime('-29 days 16:00')),
        ]);
    }
}
