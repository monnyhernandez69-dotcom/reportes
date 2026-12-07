<?php

namespace App\Controllers\Api;

use CodeIgniter\HTTP\ResponseInterface;

/**
 * Inicio de sesión compartido por los tres perfiles.
 */
class Auth extends ApiController
{
    public function login(): ResponseInterface
    {
        // Límite de intentos por minuto por dirección IP (LOGIN_INTENTOS_MINUTO, 10 por defecto).
        $clave = 'login_' . md5($this->request->getIPAddress());
        if (service('throttler')->check($clave, max(1, (int) env('LOGIN_INTENTOS_MINUTO', 10)), MINUTE) === false) {
            return $this->error('Demasiados intentos. Espere un minuto e inténtelo de nuevo.', 429);
        }

        $datos = $this->entrada();
        if ($r = $this->validarDatos($datos, [
            'email'    => 'required|valid_email|max_length[150]',
            'password' => 'required|max_length[100]',
        ], [
            'email'    => ['required' => 'Escriba su correo.', 'valid_email' => 'El correo no es válido.'],
            'password' => ['required' => 'Escriba su contraseña.'],
        ])) {
            return $r;
        }

        $db      = db_connect();
        $usuario = $db->table('usuarios')->where('email', strtolower(trim($datos['email'])))->get()->getRowArray();

        if ($usuario === null || ! password_verify((string) $datos['password'], $usuario['password_hash'])) {
            return $this->error('Correo o contraseña incorrectos.', 401);
        }

        if ((int) $usuario['activo'] !== 1) {
            return $this->error('Su cuenta está desactivada. Contacte al administrador.', 403);
        }

        // Actualiza el hash si cambió el algoritmo por defecto de PHP.
        $cambios = ['ultimo_acceso' => date('Y-m-d H:i:s')];
        if (password_needs_rehash($usuario['password_hash'], PASSWORD_DEFAULT)) {
            $cambios['password_hash'] = password_hash((string) $datos['password'], PASSWORD_DEFAULT);
        }
        $db->table('usuarios')->where('id', $usuario['id'])->update($cambios);

        session()->regenerate(true);
        session()->set('usuario_id', (int) $usuario['id']);

        $auth = $this->auth();
        $auth->cargar((int) $usuario['id']);

        return $this->ok($auth->perfilPublico(), 'Bienvenido(a), ' . $usuario['nombre'] . '.');
    }

    public function logout(): ResponseInterface
    {
        session()->destroy();

        return $this->ok(null, 'Sesión cerrada.');
    }

    public function me(): ResponseInterface
    {
        return $this->ok($this->auth()->perfilPublico());
    }

    /**
     * Cambio de contraseña del propio usuario.
     */
    public function cambiarPassword(): ResponseInterface
    {
        $datos = $this->entrada();
        if ($r = $this->validarDatos($datos, [
            'actual'    => 'required',
            'nueva'     => 'required|min_length[8]|max_length[72]',
            'confirmar' => 'required|matches[nueva]',
        ], [
            'nueva'     => ['min_length' => 'La nueva contraseña debe tener al menos 8 caracteres.'],
            'confirmar' => ['matches' => 'La confirmación no coincide.'],
        ])) {
            return $r;
        }

        $db      = db_connect();
        $usuario = $db->table('usuarios')->where('id', $this->auth()->id())->get()->getRowArray();

        if (! password_verify((string) $datos['actual'], $usuario['password_hash'])) {
            return $this->error('La contraseña actual no es correcta.', 422, ['actual' => 'Contraseña incorrecta.']);
        }

        $db->table('usuarios')->where('id', $usuario['id'])->update([
            'password_hash' => password_hash((string) $datos['nueva'], PASSWORD_DEFAULT),
            'updated_at'    => date('Y-m-d H:i:s'),
        ]);

        return $this->ok(null, 'Contraseña actualizada.');
    }
}
