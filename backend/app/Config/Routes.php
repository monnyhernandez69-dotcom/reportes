<?php

use CodeIgniter\Router\RouteCollection;

/** @var RouteCollection $routes */

// Página de inicio de la API: redirige a la aplicación Angular publicada en public/app/.
$routes->get('/', static fn () => redirect()->to(base_url('app/index.html')));
$routes->get('app', static fn () => redirect()->to(base_url('app/index.html')));

/*
 * API REST (JSON). Filtros:
 *  - auth:    sesión válida y cuenta activa (se revisa en cada solicitud)
 *  - permiso: el rol debe tener al menos uno de los permisos indicados
 * Los filtros cors y solicitudapi se aplican a todo api/* en Config\Filters.
 */
$routes->group('api', ['namespace' => 'App\Controllers\Api'], static function (RouteCollection $routes): void {
    $acceso = static fn (string ...$permisos): array => [
        'filter' => $permisos === [] ? ['auth'] : ['auth', 'permiso:' . implode(',', $permisos)],
    ];

    // Preflight CORS
    $routes->options('(:any)', static fn () => service('response')->setStatusCode(204));

    // ---------------- Autenticación ----------------
    $routes->get('salud', 'Salud::index');
    $routes->post('auth/login', 'Auth::login');
    $routes->post('auth/logout', 'Auth::logout');
    $routes->get('auth/me', 'Auth::me', $acceso());
    $routes->post('auth/password', 'Auth::cambiarPassword', $acceso());

    // ---------------- Catálogos para formularios ----------------
    $routes->get('catalogos', 'Catalogos::index', $acceso());
    $routes->get('edificios/(:num)/areas', 'Catalogos::areas/$1', $acceso());

    // ---------------- Reportes ----------------
    $ver = ['reportes.ver_propios', 'reportes.ver_asignados', 'reportes.ver_todos'];
    $routes->get('reportes', 'Reportes::index', $acceso(...$ver));
    $routes->get('reportes/resumen', 'Reportes::resumen', $acceso(...$ver));
    $routes->post('reportes', 'Reportes::create', $acceso('reportes.crear'));
    $routes->get('reportes/(:num)', 'Reportes::show/$1', $acceso(...$ver));
    $routes->post('reportes/(:num)/comentarios', 'Reportes::comentar/$1', $acceso('reportes.comentar'));
    $routes->post('reportes/(:num)/asignar', 'Reportes::asignar/$1', $acceso('reportes.asignar'));
    $routes->post('reportes/(:num)/estado', 'Reportes::estado/$1', $acceso('reportes.cambiar_estado'));
    $routes->post('reportes/(:num)/prioridad', 'Reportes::prioridad/$1', $acceso('reportes.cambiar_prioridad'));
    $routes->post('reportes/(:num)/seguimientos', 'Reportes::seguimiento/$1', $acceso('seguimientos.registrar'));
    $routes->get('seguimientos/mios', 'Reportes::misSeguimientos', $acceso('seguimientos.registrar'));

    // Evidencias: el controlador verifica además el acceso al reporte.
    $routes->get('evidencias/(:num)', 'Evidencias::show/$1', $acceso(...$ver));

    // ---------------- Administración ----------------
    $routes->get('dashboard', 'Dashboard::index', $acceso('dashboard.ver'));
    $routes->get('informes', 'Dashboard::informes', $acceso('informes.ver'));

    $routes->get('responsables', 'Usuarios::responsables', $acceso('reportes.asignar', 'reportes.ver_todos'));
    $routes->get('usuarios', 'Usuarios::index', $acceso('usuarios.gestionar'));
    $routes->post('usuarios', 'Usuarios::create', $acceso('usuarios.gestionar'));
    $routes->put('usuarios/(:num)', 'Usuarios::update/$1', $acceso('usuarios.gestionar'));
    $routes->patch('usuarios/(:num)/estado', 'Usuarios::estado/$1', $acceso('usuarios.gestionar'));

    $routes->get('roles', 'Roles::index', $acceso('roles.gestionar'));
    $routes->post('roles', 'Roles::create', $acceso('roles.gestionar'));
    $routes->put('roles/(:num)', 'Roles::update/$1', $acceso('roles.gestionar'));
    $routes->delete('roles/(:num)', 'Roles::delete/$1', $acceso('roles.gestionar'));

    $tipos = '(edificios|areas|categorias|prioridades|estados)';
    $routes->get("catalogos/{$tipos}", 'CatalogosAdmin::index/$1', $acceso('catalogos.gestionar'));
    $routes->post("catalogos/{$tipos}", 'CatalogosAdmin::create/$1', $acceso('catalogos.gestionar'));
    $routes->put("catalogos/{$tipos}/(:num)", 'CatalogosAdmin::update/$1/$2', $acceso('catalogos.gestionar'));
    $routes->delete("catalogos/{$tipos}/(:num)", 'CatalogosAdmin::delete/$1/$2', $acceso('catalogos.gestionar'));
});
