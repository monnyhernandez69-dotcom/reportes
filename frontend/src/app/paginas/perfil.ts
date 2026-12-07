import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { TIPOS_USUARIO } from '../core/formato';
import { NotificacionService } from '../core/notificacion.service';
import { Encabezado } from '../shared/encabezado';

/** Datos de la cuenta y cambio de contraseña. */
@Component({
  selector: 'app-perfil',
  imports: [ReactiveFormsModule, Encabezado],
  template: `
    <app-encabezado titulo="Mi cuenta" icono="person-gear" />
    <div class="row g-4">
      <div class="col-lg-5">
        <div class="card">
          <div class="card-header">Datos</div>
          @if (auth.usuario(); as u) {
            <dl class="card-body row mb-0">
              <dt class="col-5">Nombre</dt><dd class="col-7">{{ u.nombre }} {{ u.apellidos }}</dd>
              <dt class="col-5">Correo</dt><dd class="col-7 text-break">{{ u.email }}</dd>
              <dt class="col-5">Tipo</dt><dd class="col-7">{{ tipos[u.tipo] ?? u.tipo }}</dd>
              <dt class="col-5">Matrícula</dt><dd class="col-7">{{ u.matricula ?? '—' }}</dd>
              <dt class="col-5">Rol</dt><dd class="col-7 mb-0">{{ u.rol }}</dd>
            </dl>
          }
        </div>
      </div>
      <div class="col-lg-7">
        <form class="card" [formGroup]="form" (ngSubmit)="cambiar()">
          <div class="card-header">Cambiar contraseña</div>
          <div class="card-body">
            <div class="mb-3">
              <label class="form-label" for="actual">Contraseña actual</label>
              <input id="actual" type="password" class="form-control" formControlName="actual" autocomplete="current-password" />
            </div>
            <div class="mb-3">
              <label class="form-label" for="nueva">Nueva contraseña</label>
              <input id="nueva" type="password" class="form-control" formControlName="nueva" autocomplete="new-password" />
              <div class="form-text">Mínimo 8 caracteres.</div>
            </div>
            <div class="mb-3">
              <label class="form-label" for="confirmar">Confirmar contraseña</label>
              <input id="confirmar" type="password" class="form-control" formControlName="confirmar" autocomplete="new-password" />
            </div>
          </div>
          <div class="card-footer bg-white text-end">
            <button class="btn btn-primary" [disabled]="form.invalid || enviando()"><i class="bi bi-key"></i> Actualizar contraseña</button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class Perfil {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly notificacion = inject(NotificacionService);
  private readonly fb = inject(FormBuilder);
  readonly enviando = signal(false);
  readonly tipos = TIPOS_USUARIO;

  readonly form = this.fb.nonNullable.group({
    actual: ['', Validators.required],
    nueva: ['', [Validators.required, Validators.minLength(8)]],
    confirmar: ['', Validators.required],
  });

  async cambiar(): Promise<void> {
    const v = this.form.getRawValue();
    if (v.nueva !== v.confirmar) {
      this.notificacion.info('La confirmación no coincide.');
      return;
    }
    this.enviando.set(true);
    try {
      const r = await this.api.post('auth/password', v);
      this.form.reset();
      this.notificacion.exito(r.mensaje ?? 'Contraseña actualizada.');
    } catch (e) {
      this.notificacion.error(e);
    } finally {
      this.enviando.set(false);
    }
  }
}
