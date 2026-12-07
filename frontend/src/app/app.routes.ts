import { Routes } from '@angular/router';
import { authGuard, invitadoGuard, permisoGuard } from './core/guards';
import { Shell } from './layout/shell';

/**
 * Rutas de la aplicación. Cada pantalla se carga bajo demanda (lazy loading)
 * y declara en data.permisos lo que necesita para mostrarse.
 */
export const routes: Routes = [
  {
    path: 'login',
    canActivate: [invitadoGuard],
    title: 'Iniciar sesión · Reportes Institucionales',
    loadComponent: () => import('./paginas/login').then((m) => m.Login),
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    canActivateChild: [permisoGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      {
        path: 'inicio',
        title: 'Inicio',
        data: { permisos: ['reportes.ver_propios', 'reportes.ver_asignados'] },
        loadComponent: () => import('./paginas/inicio').then((m) => m.Inicio),
      },
      {
        path: 'reportes/nuevo',
        title: 'Nuevo reporte',
        data: { permisos: ['reportes.crear'] },
        loadComponent: () => import('./paginas/reportante/nuevo-reporte').then((m) => m.NuevoReporte),
      },
      {
        path: 'mis-reportes',
        title: 'Mis reportes',
        data: { permisos: ['reportes.ver_propios'] },
        loadComponent: () => import('./paginas/reportante/mis-reportes').then((m) => m.MisReportes),
      },
      {
        path: 'reportes/:id',
        title: 'Detalle del reporte',
        data: { permisos: ['reportes.ver_propios', 'reportes.ver_asignados', 'reportes.ver_todos'] },
        loadComponent: () => import('./paginas/detalle-reporte').then((m) => m.DetalleReporteComponent),
      },
      {
        path: 'atencion/reportes',
        title: 'Reportes asignados',
        data: { permisos: ['reportes.ver_asignados'] },
        loadComponent: () => import('./paginas/atencion/reportes-asignados').then((m) => m.ReportesAsignados),
      },
      {
        path: 'atencion/seguimiento',
        title: 'Seguimiento',
        data: { permisos: ['seguimientos.registrar'] },
        loadComponent: () => import('./paginas/atencion/seguimiento').then((m) => m.Seguimiento),
      },
      {
        path: 'admin/dashboard',
        title: 'Dashboard',
        data: { permisos: ['dashboard.ver'] },
        loadComponent: () => import('./paginas/admin/dashboard').then((m) => m.DashboardAdmin),
      },
      {
        path: 'admin/reportes',
        title: 'Todos los reportes',
        data: { permisos: ['reportes.ver_todos'] },
        loadComponent: () => import('./paginas/admin/todos-reportes').then((m) => m.TodosReportes),
      },
      {
        path: 'admin/usuarios',
        title: 'Usuarios',
        data: { permisos: ['usuarios.gestionar'] },
        loadComponent: () => import('./paginas/admin/usuarios').then((m) => m.Usuarios),
      },
      {
        path: 'admin/roles',
        title: 'Roles y permisos',
        data: { permisos: ['roles.gestionar'] },
        loadComponent: () => import('./paginas/admin/roles').then((m) => m.Roles),
      },
      {
        path: 'admin/catalogos',
        title: 'Catálogos',
        data: { permisos: ['catalogos.gestionar'] },
        loadComponent: () => import('./paginas/admin/catalogos').then((m) => m.Catalogos),
      },
      {
        path: 'admin/informes',
        title: 'Informes',
        data: { permisos: ['informes.ver'] },
        loadComponent: () => import('./paginas/admin/informes').then((m) => m.Informes),
      },
      {
        path: 'perfil',
        title: 'Mi cuenta',
        loadComponent: () => import('./paginas/perfil').then((m) => m.Perfil),
      },
      {
        path: '**',
        title: 'No encontrado',
        loadComponent: () => import('./paginas/no-encontrado').then((m) => m.NoEncontrado),
      },
    ],
  },
];
