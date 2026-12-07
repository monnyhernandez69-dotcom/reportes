import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Offcanvas } from 'bootstrap';
import { AuthService } from '../core/auth.service';
import { NotificacionService } from '../core/notificacion.service';

interface ElementoMenu {
  texto: string;
  icono: string;
  ruta: string;
  permisos: string[];
  grupo: string;
}

/** Menú completo; cada perfil ve solo las opciones para las que tiene permiso. */
const MENU: ElementoMenu[] = [
  { grupo: 'General', texto: 'Inicio', icono: 'house-door', ruta: '/inicio', permisos: ['reportes.ver_propios', 'reportes.ver_asignados'] },
  { grupo: 'Mis reportes', texto: 'Nuevo reporte', icono: 'plus-circle', ruta: '/reportes/nuevo', permisos: ['reportes.crear'] },
  { grupo: 'Mis reportes', texto: 'Mis reportes', icono: 'card-list', ruta: '/mis-reportes', permisos: ['reportes.ver_propios'] },
  { grupo: 'Atención', texto: 'Reportes asignados', icono: 'tools', ruta: '/atencion/reportes', permisos: ['reportes.ver_asignados'] },
  { grupo: 'Atención', texto: 'Seguimiento', icono: 'journal-check', ruta: '/atencion/seguimiento', permisos: ['seguimientos.registrar'] },
  { grupo: 'Administración', texto: 'Dashboard', icono: 'speedometer2', ruta: '/admin/dashboard', permisos: ['dashboard.ver'] },
  { grupo: 'Administración', texto: 'Todos los reportes', icono: 'clipboard-data', ruta: '/admin/reportes', permisos: ['reportes.ver_todos'] },
  { grupo: 'Administración', texto: 'Usuarios', icono: 'people', ruta: '/admin/usuarios', permisos: ['usuarios.gestionar'] },
  { grupo: 'Administración', texto: 'Roles y permisos', icono: 'shield-lock', ruta: '/admin/roles', permisos: ['roles.gestionar'] },
  { grupo: 'Administración', texto: 'Catálogos', icono: 'collection', ruta: '/admin/catalogos', permisos: ['catalogos.gestionar'] },
  { grupo: 'Administración', texto: 'Informes', icono: 'file-earmark-bar-graph', ruta: '/admin/informes', permisos: ['informes.ver'] },
];

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="app-topbar navbar navbar-dark sticky-top px-3 shadow-sm">
      <div class="d-flex align-items-center gap-2">
        <button class="btn btn-link text-white d-lg-none p-1" type="button" data-bs-toggle="offcanvas" data-bs-target="#menuLateral" aria-controls="menuLateral" aria-label="Abrir menú">
          <i class="bi bi-list fs-4"></i>
        </button>
        <a class="navbar-brand d-flex align-items-center gap-2 fw-semibold" [routerLink]="auth.rutaInicio()">
          <i class="bi bi-building-gear fs-4"></i>
          <span class="d-none d-sm-inline">Reportes Institucionales</span>
        </a>
      </div>
      <div class="dropdown">
        <button class="btn btn-link text-white text-decoration-none dropdown-toggle d-flex align-items-center gap-2" data-bs-toggle="dropdown" aria-expanded="false">
          <span class="rounded-circle bg-white text-primary fw-bold d-inline-grid" style="width:34px;height:34px;place-items:center">{{ iniciales() }}</span>
          <span class="d-none d-md-inline text-start lh-sm">
            <span class="d-block">{{ usuario()?.nombre }} {{ usuario()?.apellidos }}</span>
            <small class="opacity-75">{{ usuario()?.rol }}</small>
          </span>
        </button>
        <ul class="dropdown-menu dropdown-menu-end shadow">
          <li><span class="dropdown-item-text small text-body-secondary">{{ usuario()?.email }}</span></li>
          <li><hr class="dropdown-divider" /></li>
          <li><a class="dropdown-item" routerLink="/perfil"><i class="bi bi-person-gear me-2"></i>Mi cuenta</a></li>
          <li><button class="dropdown-item text-danger" (click)="salir()"><i class="bi bi-box-arrow-right me-2"></i>Cerrar sesión</button></li>
        </ul>
      </div>
    </header>

    <div class="d-flex">
      <nav class="app-sidebar offcanvas-lg offcanvas-start flex-shrink-0" tabindex="-1" id="menuLateral" aria-label="Menú principal">
        <div class="offcanvas-header border-bottom">
          <h2 class="offcanvas-title h5">Menú</h2>
          <button type="button" class="btn-close" data-bs-dismiss="offcanvas" data-bs-target="#menuLateral" aria-label="Cerrar"></button>
        </div>
        <div class="offcanvas-body d-block p-2">
          @for (grupo of menu(); track grupo.nombre) {
            <div class="menu-titulo">{{ grupo.nombre }}</div>
            <ul class="nav flex-column gap-1">
              @for (item of grupo.elementos; track item.ruta) {
                <li class="nav-item">
                  <a class="nav-link" [routerLink]="item.ruta" routerLinkActive="active" (click)="cerrarMenu()">
                    <i class="bi bi-{{ item.icono }}"></i>{{ item.texto }}
                  </a>
                </li>
              }
            </ul>
          }
        </div>
      </nav>

      <main class="app-contenido flex-grow-1 p-3 p-md-4">
        <router-outlet />
      </main>
    </div>
  `,
})
export class Shell {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notificacion = inject(NotificacionService);

  protected readonly usuario = this.auth.usuario;

  protected readonly iniciales = computed(() => {
    const u = this.usuario();
    return u ? `${u.nombre[0] ?? ''}${u.apellidos[0] ?? ''}`.toUpperCase() : '';
  });

  protected readonly menu = computed(() => {
    this.usuario(); // recalcula al cambiar la sesión
    const visibles = MENU.filter((m) => this.auth.puede(...m.permisos));
    const grupos: { nombre: string; elementos: ElementoMenu[] }[] = [];
    for (const m of visibles) {
      let g = grupos.find((x) => x.nombre === m.grupo);
      if (!g) grupos.push((g = { nombre: m.grupo, elementos: [] }));
      g.elementos.push(m);
    }
    return grupos;
  });

  cerrarMenu(): void {
    const el = document.getElementById('menuLateral');
    if (el && window.innerWidth < 992) Offcanvas.getInstance(el)?.hide();
  }

  async salir(): Promise<void> {
    if (!(await this.notificacion.confirmar('Cerrar sesión', '¿Desea salir del sistema?', 'Salir'))) return;
    await this.auth.logout();
    await this.router.navigate(['/login']);
    this.notificacion.info('Sesión cerrada.');
  }
}
