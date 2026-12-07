import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { NotificacionService } from '../core/notificacion.service';

/** Inicio de sesión compartido por los tres perfiles. */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <div class="login-fondo d-flex align-items-center justify-content-center p-3">
      <div class="card shadow-lg border-0" style="max-width: 420px; width: 100%">
        <div class="card-body p-4 p-md-5">
          <div class="text-center mb-4">
            <div class="d-inline-grid bg-primary-subtle text-primary rounded-circle mb-3" style="width:64px;height:64px;place-items:center">
              <i class="bi bi-building-gear fs-2"></i>
            </div>
            <h1 class="h4 mb-1">Sistema de Reportes Institucionales</h1>
            <p class="text-body-secondary small mb-0">Reporte fallas y consulte su atención</p>
          </div>

          @if (expirada()) {
            <div class="alert alert-warning small py-2"><i class="bi bi-clock-history me-1"></i> Su sesión terminó. Inicie sesión de nuevo.</div>
          }

          <form [formGroup]="form" (ngSubmit)="entrar()" novalidate>
            <div class="mb-3">
              <label for="email" class="form-label">Correo institucional</label>
              <div class="input-group">
                <span class="input-group-text"><i class="bi bi-envelope"></i></span>
                <input id="email" type="email" class="form-control" formControlName="email" autocomplete="username"
                  [class.is-invalid]="invalido('email')" placeholder="usuario@demo.local" />
                <div class="invalid-feedback">Escriba un correo válido.</div>
              </div>
            </div>
            <div class="mb-4">
              <label for="password" class="form-label">Contraseña</label>
              <div class="input-group">
                <span class="input-group-text"><i class="bi bi-lock"></i></span>
                <input id="password" [type]="verPassword() ? 'text' : 'password'" class="form-control" formControlName="password"
                  autocomplete="current-password" [class.is-invalid]="invalido('password')" />
                <button class="btn btn-outline-secondary" type="button" (click)="verPassword.set(!verPassword())" [attr.aria-label]="verPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'">
                  <i class="bi" [class.bi-eye]="!verPassword()" [class.bi-eye-slash]="verPassword()"></i>
                </button>
                <div class="invalid-feedback">Escriba su contraseña.</div>
              </div>
            </div>
            <button type="submit" class="btn btn-primary w-100 py-2" [disabled]="enviando()">
              @if (enviando()) {
                <span class="spinner-border spinner-border-sm me-2"></span>Verificando...
              } @else {
                <i class="bi bi-box-arrow-in-right me-1"></i> Iniciar sesión
              }
            </button>
          </form>

          <details class="mt-4 small">
            <summary class="text-body-secondary">Cuentas de demostración</summary>
            <div class="list-group list-group-flush mt-2">
              @for (c of demos; track c.email) {
                <button type="button" class="list-group-item list-group-item-action px-2" (click)="usarDemo(c.email, c.password)">
                  <strong>{{ c.perfil }}</strong> · {{ c.email }}
                </button>
              }
            </div>
          </details>
        </div>
      </div>
    </div>
  `,
})
export class Login implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  private readonly notificacion = inject(NotificacionService);

  readonly enviando = signal(false);
  readonly verPassword = signal(false);
  readonly expirada = signal(false);

  /** Solo para el entorno local de demostración (ver README). */
  readonly demos = [
    { perfil: 'Administrador', email: 'admin@demo.local', password: 'Admin2026!' },
    { perfil: 'Personal de atención', email: 'tecnico@demo.local', password: 'Tecnico2026!' },
    { perfil: 'Reportante (alumno)', email: 'alumno@demo.local', password: 'Usuario2026!' },
  ];

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  ngOnInit(): void {
    if (this.ruta.snapshot.queryParamMap.has('expirada')) {
      this.expirada.set(true);
      this.auth.olvidarSesion();
    }
  }

  invalido(campo: 'email' | 'password'): boolean {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || c.dirty);
  }

  usarDemo(email: string, password: string): void {
    this.form.setValue({ email, password });
  }

  async entrar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    try {
      const { email, password } = this.form.getRawValue();
      const usuario = await this.auth.login(email, password);
      this.notificacion.exito(`Bienvenido(a), ${usuario.nombre}.`);
      await this.router.navigateByUrl(this.auth.rutaInicio());
    } catch (e) {
      this.notificacion.error(e, 'No fue posible iniciar sesión');
    } finally {
      this.enviando.set(false);
    }
  }
}
