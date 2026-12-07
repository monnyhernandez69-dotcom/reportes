import { Component, ElementRef, OnDestroy, OnInit, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Modal } from 'bootstrap';
import { AdminService } from '../../core/admin.service';
import { ErrorApi } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { esc, fmtFechaHora, TIPOS_USUARIO } from '../../core/formato';
import { Rol, UsuarioAdmin } from '../../core/modelos';
import { NotificacionService } from '../../core/notificacion.service';
import { Encabezado } from '../../shared/encabezado';
import { AccionTabla, ColumnaTabla, TablaDatos } from '../../shared/tabla-datos';

/** Administración de cuentas: alta, edición y activación/desactivación. */
@Component({
  selector: 'app-usuarios',
  imports: [ReactiveFormsModule, Encabezado, TablaDatos],
  template: `
    <app-encabezado titulo="Usuarios" descripcion="Cuentas de alumnos, docentes, trabajadores y personal. Las cuentas no se eliminan: se desactivan." icono="people">
      <button class="btn btn-primary" (click)="nuevo()"><i class="bi bi-person-plus"></i> Nuevo usuario</button>
    </app-encabezado>

    <div class="card">
      <div class="card-body">
        <app-tabla-datos [columnas]="columnas" [datos]="usuarios()" [exportar]="true" tituloExportacion="Usuarios" (accion)="alAccion($event)" />
      </div>
    </div>

    <div class="modal fade" #modal tabindex="-1" aria-labelledby="tituloUsuario" aria-hidden="true">
      <div class="modal-dialog modal-lg modal-dialog-centered">
        <form class="modal-content" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
          <div class="modal-header">
            <h2 class="modal-title h5" id="tituloUsuario">{{ editando() ? 'Editar usuario' : 'Nuevo usuario' }}</h2>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button>
          </div>
          <div class="modal-body">
            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label requerido" for="u-nombre">Nombre</label>
                <input id="u-nombre" class="form-control" formControlName="nombre" [class.is-invalid]="invalido('nombre')" />
                <div class="invalid-feedback">{{ mensaje('nombre') }}</div>
              </div>
              <div class="col-md-6">
                <label class="form-label requerido" for="u-apellidos">Apellidos</label>
                <input id="u-apellidos" class="form-control" formControlName="apellidos" [class.is-invalid]="invalido('apellidos')" />
                <div class="invalid-feedback">{{ mensaje('apellidos') }}</div>
              </div>
              <div class="col-md-6">
                <label class="form-label requerido" for="u-email">Correo</label>
                <input id="u-email" type="email" class="form-control" formControlName="email" [class.is-invalid]="invalido('email')" />
                <div class="invalid-feedback">{{ mensaje('email') }}</div>
              </div>
              <div class="col-md-6">
                <label class="form-label" [class.requerido]="!editando()" for="u-password">Contraseña</label>
                <input id="u-password" type="password" class="form-control" formControlName="password" autocomplete="new-password"
                  [placeholder]="editando() ? 'Déjela vacía para conservarla' : 'Mínimo 8 caracteres'" [class.is-invalid]="invalido('password')" />
                <div class="invalid-feedback">{{ mensaje('password') }}</div>
              </div>
              <div class="col-md-4">
                <label class="form-label requerido" for="u-rol">Rol</label>
                <select id="u-rol" class="form-select" formControlName="rol_id" [class.is-invalid]="invalido('rol_id')">
                  <option value="">Seleccione...</option>
                  @for (r of roles(); track r.id) {
                    <option [value]="r.id">{{ r.nombre }}</option>
                  }
                </select>
                <div class="invalid-feedback">{{ mensaje('rol_id') }}</div>
              </div>
              <div class="col-md-4">
                <label class="form-label requerido" for="u-tipo">Tipo</label>
                <select id="u-tipo" class="form-select" formControlName="tipo">
                  @for (t of tipos; track t[0]) {
                    <option [value]="t[0]">{{ t[1] }}</option>
                  }
                </select>
              </div>
              <div class="col-md-4">
                <label class="form-label" for="u-matricula">Matrícula / número</label>
                <input id="u-matricula" class="form-control" formControlName="matricula" />
              </div>
              <div class="col-md-4">
                <label class="form-label" for="u-telefono">Teléfono</label>
                <input id="u-telefono" class="form-control" formControlName="telefono" />
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
            <button type="submit" class="btn btn-primary" [disabled]="enviando()"><i class="bi bi-save"></i> Guardar</button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class Usuarios implements OnInit, OnDestroy {
  private readonly admin = inject(AdminService);
  private readonly auth = inject(AuthService);
  private readonly notificacion = inject(NotificacionService);
  private readonly fb = inject(FormBuilder);
  private readonly modalRef = viewChild.required<ElementRef<HTMLElement>>('modal');
  private modal?: Modal;

  readonly usuarios = signal<UsuarioAdmin[]>([]);
  readonly roles = signal<Rol[]>([]);
  readonly editando = signal<number | null>(null);
  readonly enviando = signal(false);
  readonly erroresServidor = signal<Record<string, string>>({});
  readonly tipos = Object.entries(TIPOS_USUARIO);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(80)]],
    apellidos: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email]],
    password: [''],
    rol_id: ['', Validators.required],
    tipo: ['alumno', Validators.required],
    matricula: [''],
    telefono: [''],
  });

  readonly columnas: ColumnaTabla[] = [
    { title: 'Nombre', data: 'nombre', render: (_: string, t: string, u: UsuarioAdmin) => esc(`${u.nombre} ${u.apellidos}`) },
    { title: 'Correo', data: 'email', render: (v: string) => esc(v) },
    { title: 'Rol', data: 'rol', render: (v: string) => esc(v) },
    { title: 'Tipo', data: 'tipo', render: (v: string) => esc(TIPOS_USUARIO[v] ?? v) },
    { title: 'Matrícula', data: 'matricula', defaultContent: '', render: (v: string | null) => esc(v ?? '') },
    { title: 'Reportes', data: 'reportes', className: 'text-end' },
    {
      title: 'Último acceso',
      data: 'ultimo_acceso',
      defaultContent: '',
      className: 'small text-nowrap',
      render: (v: string | null, t: string) => (t === 'display' ? (v ? fmtFechaHora(v) : '<span class="text-body-secondary">Nunca</span>') : (v ?? '')),
    },
    {
      title: 'Estado',
      data: 'activo',
      render: (v: number, t: string) =>
        t === 'display' ? (v ? '<span class="badge text-bg-success">Activa</span>' : '<span class="badge text-bg-secondary">Inactiva</span>') : v ? 'Activa' : 'Inactiva',
    },
    {
      title: 'Acciones',
      data: 'id',
      responsivePriority: 1,
      orderable: false,
      searchable: false,
      className: 'no-exportar text-end text-nowrap',
      render: (id: number, _t: string, u: UsuarioAdmin) =>
        `<button class="btn btn-sm btn-outline-primary" data-accion="editar" data-id="${id}" title="Editar"><i class="bi bi-pencil"></i></button> ` +
        (u.activo
          ? `<button class="btn btn-sm btn-outline-danger" data-accion="desactivar" data-id="${id}" title="Desactivar"><i class="bi bi-person-slash"></i></button>`
          : `<button class="btn btn-sm btn-outline-success" data-accion="activar" data-id="${id}" title="Activar"><i class="bi bi-person-check"></i></button>`),
    },
  ];

  async ngOnInit(): Promise<void> {
    try {
      const [usuarios, roles] = await Promise.all([this.admin.usuarios(), this.admin.roles()]);
      this.usuarios.set(usuarios);
      this.roles.set(roles.roles);
    } catch (e) {
      this.notificacion.error(e);
    }
  }

  ngOnDestroy(): void {
    this.modal?.dispose();
  }

  invalido(campo: string): boolean {
    const c = this.form.get(campo);
    return !!this.erroresServidor()[campo] || (!!c && c.invalid && (c.touched || c.dirty));
  }

  mensaje(campo: string): string {
    const servidor = this.erroresServidor()[campo];
    if (servidor) return servidor;
    const c = this.form.get(campo);
    if (c?.errors?.['required']) return 'Campo obligatorio.';
    if (c?.errors?.['email']) return 'Correo no válido.';
    if (c?.errors?.['minlength']) return 'Mínimo 8 caracteres.';
    return 'Valor no válido.';
  }

  nuevo(): void {
    this.editando.set(null);
    this.form.reset({ tipo: 'alumno', rol_id: String(this.roles().find((r) => r.clave === 'reportante')?.id ?? '') });
    this.form.controls.password.setValidators([Validators.required, Validators.minLength(8)]);
    this.abrir();
  }

  private editar(u: UsuarioAdmin): void {
    this.editando.set(u.id);
    this.form.reset({
      nombre: u.nombre,
      apellidos: u.apellidos,
      email: u.email,
      password: '',
      rol_id: String(u.rol_id),
      tipo: u.tipo,
      matricula: u.matricula ?? '',
      telefono: u.telefono ?? '',
    });
    this.form.controls.password.setValidators([Validators.minLength(8)]);
    this.abrir();
  }

  private abrir(): void {
    this.form.controls.password.updateValueAndValidity();
    this.erroresServidor.set({});
    this.modal ??= new Modal(this.modalRef().nativeElement);
    this.modal.show();
  }

  async alAccion(e: AccionTabla): Promise<void> {
    const u = this.usuarios().find((x) => x.id === e.id);
    if (!u) return;
    if (e.accion === 'editar') {
      this.editar(u);
      return;
    }
    const activar = e.accion === 'activar';
    if (!activar && u.id === this.auth.usuario()?.id) {
      this.notificacion.info('No puede desactivar su propia cuenta.');
      return;
    }
    const confirmado = await this.notificacion.confirmar(
      activar ? 'Activar cuenta' : 'Desactivar cuenta',
      activar ? `${u.nombre} ${u.apellidos} podrá iniciar sesión.` : `${u.nombre} ${u.apellidos} ya no podrá iniciar sesión. Su historial se conserva.`,
      activar ? 'Activar' : 'Desactivar',
      !activar,
    );
    if (!confirmado) return;
    try {
      const r = await this.admin.cambiarEstadoUsuario(u.id, activar);
      this.actualizarFila(r.data);
      this.notificacion.exito(r.mensaje ?? 'Listo.');
    } catch (err) {
      this.notificacion.error(err);
    }
  }

  async guardar(): Promise<void> {
    this.erroresServidor.set({});
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    try {
      const r = await this.admin.guardarUsuario(this.editando(), this.form.getRawValue());
      this.modal?.hide();
      this.notificacion.exito(r.mensaje ?? 'Guardado.');
      this.usuarios.set(await this.admin.usuarios());
    } catch (e) {
      if (e instanceof ErrorApi) this.erroresServidor.set(e.errores);
      this.notificacion.error(e);
    } finally {
      this.enviando.set(false);
    }
  }

  private actualizarFila(u: UsuarioAdmin): void {
    this.usuarios.update((lista) => lista.map((x) => (x.id === u.id ? { ...x, ...u } : x)));
  }
}
