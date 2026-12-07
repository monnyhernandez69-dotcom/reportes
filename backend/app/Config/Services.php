<?php

namespace Config;

use CodeIgniter\Config\BaseService;

/**
 * Services Configuration file.
 *
 * Services are simply other classes/libraries that the system uses
 * to do its job. This is used by CodeIgniter to allow the core of the
 * framework to be swapped out easily without affecting the usage within
 * the rest of your application.
 *
 * This file holds any application-specific services, or service overrides
 * that you might need. An example has been included with the general
 * method format you should use for your service methods. For more examples,
 * see the core Services file at system/Config/Services.php.
 */
class Services extends BaseService
{
    /**
     * Contexto de seguridad (usuario y permisos) de la solicitud actual.
     */
    public static function autorizacion(bool $getShared = true): \App\Libraries\Autorizacion
    {
        if ($getShared) {
            return static::getSharedInstance('autorizacion');
        }

        return new \App\Libraries\Autorizacion();
    }

    /**
     * Almacenamiento y validación de evidencias.
     */
    public static function evidencias(bool $getShared = true): \App\Libraries\AlmacenEvidencias
    {
        if ($getShared) {
            return static::getSharedInstance('evidencias');
        }

        return new \App\Libraries\AlmacenEvidencias();
    }

    /**
     * Reglas de negocio de los reportes (transacciones e historial).
     */
    public static function gestorReportes(bool $getShared = true): \App\Libraries\GestorReportes
    {
        if ($getShared) {
            return static::getSharedInstance('gestorReportes');
        }

        return new \App\Libraries\GestorReportes();
    }
}
