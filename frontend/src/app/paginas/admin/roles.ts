import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/admin.service';
import { AuthService } from '../../core/auth.service';
import { Perfil, Permiso, Rol } from '../../core/modelos';
import { NotificacionService } from '../../core/notificacion.service';
import { Encabezado } from '../../shared/encabezado';

interface Edicion {
  id: number | null;
  clave: string;
  nombre: string;
  descripcion: string;
  perfil: Perfil;
  permisos: Set<number>;
  es_sistema: boolean;
}

const PERFILES: Record<Perfil, string> = {
  reportante: 'Usuario reportante',
  atencion: 'Personal de atención',
  admin: 'Administrador',
};

/** Roles y matriz de permisos. */
@Component({
  selector: 'app-roles',
  imports: [FormsModule, Encabezado],
  template: `
    <app-encabezado titulo="Roles y permisos" descripcion="Defina qué puede hacer cada perfil. La API comprueba estos permisos en cada solicitud." icono="shield-lock">
      <button class="btn btn-primary" (click)="nuevo()"><i class="bi bi-plus-lg"></i> Nuevo rol</button>
    </app-encabezado>

    <div class="row g-4">
      <div class="col-lg-4">
        <div class="list-group shadow-sm">
          @for (r of roles(); track r.id) {
            <button type="button" class="list-group-item list-group-item-action" [class.active]="edicion()?.id === r.id" (click)="seleccionar(r)">
              <div class="d-flex justify-content-between align-items-center">
                <strong>{{ r.nombre }}</strong>
                <span class="badge rounded-pill" [class.text-bg-light]="edicion()?.id === r.id" [class.text-bg-secondary]="edicion()?.id !== r.id">{{ r.usuarios }} usuarios</span>
              </div>
              <div class="small opacity-75">{{ perfiles[r.perfil] }} · {{ r.permisos.length }} permisos @if (r.es_sistema) { · sistema }</div>
            </button>
          }
        </div>
      </div>

      <div class="col-lg-8">
        @if (edicion(); as e) {
          <form class="card" (ngSubmit)="guardar()">
            <div class="card-header d-flex justify-content-between align-items-center">
              <span>{{ e.id ? 'Editar rol' : 'Nuevo rol' }}</span>
              @if (e.es_sistema) { <span class="badge text-bg-info">Rol del sistema</span> }
            </div>
            <div class="card-body">
              <div class="row g-3 mb-3">
                <div class="col-md-6">
                  <label class="form-label requerido" for="r-nombre">Nombre</label>
                  <input id="r-nombre" name="nombre" class="form-control" [(ngModel)]="e.nombre" required maxlength="80" />
                </div>
                <div class="col-md-6">
                  <label class="form-label requerido" for="r-clave">Clave</label>
                  <input id="r-clave" name="clave" class="form-control font-monospace" [(ngModel)]="e.clave" [disabled]="e.es_sistema" required maxlength="40" pattern="[a-z0-9_-]+" />
                  <div class="form-text">Minúsculas, números, guion o guion bajo.</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label requerido" for="r-perfil">Perfil de menú</label>
                  <select id="r-perfil" name="perfil" class="form-select" [(ngModel)]="e.perfil" [disabled]="e.es_sistema">
                    @for (p of listaPerfiles; track p[0]) {
                      <option [value]="p[0]">{{ p[1] }}</option>
                    }
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label" for="r-desc">Descripción</label>
                  <input id="r-desc" name="descripcion" class="form-control" [(ngModel)]="e.descripcion" maxlength="255" />
                </div>
              </div>

              <h3 class="h6 border-bottom pb-2">Permisos</h3>
              <div class="row g-3">
                @for (m of modulos(); track m.nombre) {
                  <div class="col-md-4">
                    <div class="fw-semibold small text-uppercase text-body-secondary mb-2">{{ m.nombre }}</div>
                    @for (p of m.permisos; track p.id) {
                      <div class="form-check">
                        <input class="form-check-input" type="checkbox" [id]="'p' + p.id" [checked]="e.permisos.has(p.id)" (change)="alternar(p.id)" />
                        <label class="form-check-label small" [for]="'p' + p.id" [title]="p.clave">{{ p.nombre }}</label>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
            <div class="card-footer bg-white d-flex justify-content-between">
              <div>
                @if (e.id && !e.es_sistema) {
                  <button type="button" class="btn btn-outline-danger" (click)="eliminar()"><i class="bi bi-trash"></i> Eliminar</button>
                }
              </div>
              <button type="submit" class="btn btn-primary" [disabled]="enviando()"><i class="bi bi-save"></i> Guardar cambios</button>
            </div>
          </form>
        } @else {
          <div class="card card-body text-center text-body-secondary py-5">Seleccione un rol para ver sus permisos.</div>
        }
      </div>
    </div>
  `,
})
export class Roles implements OnInit {
  private readonly admin = inject(AdminService);
  private readonly auth = inject(AuthService);
  private readonly notificacion = inject(NotificacionService);

  readonly roles = signal<Rol[]>([]);
  readonly permisos = signal<Permiso[]>([]);
  readonly edicion = signal<Edicion | null>(null);
  readonly enviando = signal(false);
  readonly perfiles = PERFILES;
  readonly listaPerfiles = Object.entries(PERFILES);

  readonly modulos = computed(() => {
    const grupos: { nombre: string; permisos: Permiso[] }[] = [];
    for (const p of this.permisos()) {
      let g = grupos.find((x) => x.nombre === p.modulo);
      if (!g) grupos.push((g = { nombre: p.modulo, permisos: [] }));
      g.permisos.push(p);
    }
    return grupos;
  });

  async ngOnInit(): Promise<void> {
    await this.cargar();
    const primero = this.roles()[0];
    if (primero) this.seleccionar(primero);
  }

  async cargar(): Promise<void> {
    try {
      const d = await this.admin.roles();
      this.roles.set(d.roles);
      this.permisos.set(d.permisos);
    } catch (e) {
      this.notificacion.error(e);
    }
  }

  seleccionar(r: Rol): void {
    this.edicion.set({
      id: r.id,
      clave: r.clave,
      nombre: r.nombre,
      descripcion: r.descripcion ?? '',
      perfil: r.perfil,
      permisos: new Set(r.permisos),
      es_sistema: !!r.es_sistema,
    });
  }

  nuevo(): void {
    this.edicion.set({ id: null, clave: '', nombre: '', descripcion: '', perfil: 'reportante', permisos: new Set(), es_sistema: false });
  }

  alternar(id: number): void {
    this.edicion.update((e) => {
      if (!e) return e;
      const permisos = new Set(e.permisos);
      if (permisos.has(id)) permisos.delete(id);
      else permisos.add(id);
      return { ...e, permisos };
    });
  }

  async guardar(): Promise<void> {
    const e = this.edicion();
    if (!e) return;
    if (!e.nombre.trim() || !e.clave.trim()) {
      this.notificacion.info('Escriba el nombre y la clave del rol.');
      return;
    }
    this.enviando.set(true);
    try {
      const r = await this.admin.guardarRol(e.id, {
        clave: e.clave,
        nombre: e.nombre,
        descripcion: e.descripcion,
        perfil: e.perfil,
        permisos: [...e.permisos],
      });
      this.notificacion.exito(r.mensaje ?? 'Rol guardado.');
      await this.cargar();
      const actualizado = this.roles().find((x) => x.id === r.data.id);
      if (actualizado) this.seleccionar(actualizado);
      // Si cambió el rol propio, se actualizan los permisos de la sesión.
      if (r.data.id === this.roles().find((x) => x.clave === this.auth.usuario()?.rol_clave)?.id) {
        this.notificacion.info('Los cambios en su propio rol se aplican al recargar la página.');
      }
    } catch (err) {
      this.notificacion.error(err);
    } finally {
      this.enviando.set(false);
    }
  }

  async eliminar(): Promise<void> {
    const e = this.edicion();
    if (!e?.id) return;
    if (!(await this.notificacion.confirmar('Eliminar rol', `¿Eliminar el rol «${e.nombre}»?`, 'Eliminar', true))) return;
    try {
      await this.admin.eliminarRol(e.id);
      this.notificacion.exito('Rol eliminado.');
      this.edicion.set(null);
      await this.cargar();
    } catch (err) {
      this.notificacion.error(err);
    }
  }
}
