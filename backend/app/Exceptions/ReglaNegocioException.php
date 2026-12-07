<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * Error de validación o de regla de negocio que debe devolverse al cliente
 * con un código HTTP concreto (422, 403, 404, 409...).
 */
class ReglaNegocioException extends RuntimeException
{
    /**
     * @param array<string, string> $errores
     */
    public function __construct(string $mensaje, private int $codigoHttp = 422, private array $errores = [])
    {
        parent::__construct($mensaje);
    }

    public function codigoHttp(): int
    {
        return $this->codigoHttp;
    }

    /** @return array<string, string> */
    public function errores(): array
    {
        return $this->errores;
    }
}
