import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ErrorApi } from '../../core/api.service';
import { Area, Catalogos } from '../../core/modelos';
import { NotificacionService } from '../../core/notificacion.service';
import { ReportesService } from '../../core/reportes.service';
import { Encabezado } from '../../shared/encabezado';
import { SelectorArchivos } from '../../shared/selector-archivos';

/** Registro de una falla. Al guardar, la API genera el folio y asigna el estado Pendiente. */
@Component({
  selector: 'app-nuevo-reporte',
  imports: [ReactiveFormsModule, RouterLink, Encabezado, SelectorArchivos],
  template: `
    <app-encabezado titulo="Nuevo reporte" descripcion="Describa la falla para que el personal de atención pueda resolverla." icono="plus-circle">
      <a routerLink="/mis-reportes" class="btn btn-outline-secondary"><i class="bi bi-arrow-left"></i> Mis reportes</a>
    </app-encabezado>

    <form class="card" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
      <div class="card-body">
        <div class="row g-3">
          <div class="col-12">
            <label for="titulo" class="form-label requerido">Título</label>
            <input id="titulo" class="form-control" formControlName="titulo" maxlength="150"
              placeholder="Ejemplo: La computadora 12 no enciende" [class.is-invalid]="error('titulo')" />
            <div class="invalid-feedback">{{ error('titulo') }}</div>
          </div>

          <div class="col-md-6">
            <label for="edificio" class="form-label requerido">Edificio</label>
            <select id="edificio" class="form-select" formControlName="edificio_id" (change)="cargarAreas()" [class.is-invalid]="error('edificio_id')">
              <option value="">Seleccione...</option>
              @for (e of catalogos()?.edificios ?? []; track e.id) {
                <option [value]="e.id">{{ e.nombre }}</option>
              }
            </select>
            <div class="invalid-feedback">{{ error('edificio_id') }}</div>
          </div>

          <div class="col-md-6">
            <label for="area" class="form-label requerido">Área</label>
            <select id="area" class="form-select" formControlName="area_id" [class.is-invalid]="error('area_id')">
              <option value="">{{ cargandoAreas() ? 'Cargando áreas...' : form.value.edificio_id ? 'Seleccione...' : 'Primero elija un edificio' }}</option>
              @for (a of areas(); track a.id) {
                <option [value]="a.id">{{ a.nombre }}</option>
              }
            </select>
            <div class="invalid-feedback">{{ error('area_id') }}</div>
          </div>

          <div class="col-md-6">
            <label for="categoria" class="form-label requerido">Categoría</label>
            <select id="categoria" class="form-select" formControlName="categoria_id" [class.is-invalid]="error('categoria_id')">
              <option value="">Seleccione...</option>
              @for (c of catalogos()?.categorias ?? []; track c.id) {
                <option [value]="c.id" [title]="c.descripcion ?? ''">{{ c.nombre }}</option>
              }
            </select>
            <div class="invalid-feedback">{{ error('categoria_id') }}</div>
          </div>

          <div class="col-md-6">
            <span class="form-label requerido d-block" id="prioridad-etiqueta">Prioridad</span>
            <div class="btn-group w-100 flex-wrap" role="radiogroup" aria-labelledby="prioridad-etiqueta">
              @for (p of catalogos()?.prioridades ?? []; track p.id) {
                <input type="radio" class="btn-check" formControlName="prioridad_id" [value]="String(p.id)" [id]="'prioridad-' + p.id" />
                <label class="btn btn-outline-{{ p.color }}" [for]="'prioridad-' + p.id">{{ p.nombre }}</label>
              }
            </div>
            @if (error('prioridad_id')) {
              <div class="text-danger small mt-1">{{ error('prioridad_id') }}</div>
            }
          </div>

          <div class="col-12">
            <label for="descripcion" class="form-label requerido">Descripción</label>
            <textarea id="descripcion" class="form-control" rows="5" formControlName="descripcion" maxlength="5000"
              placeholder="¿Qué ocurre? ¿Desde cuándo? ¿Cómo identificar el equipo o lugar?" [class.is-invalid]="error('descripcion')"></textarea>
            <div class="invalid-feedback">{{ error('descripcion') }}</div>
            <div class="form-text text-end">{{ form.value.descripcion?.length ?? 0 }}/5000</div>
          </div>

          <div class="col-12">
            <span class="form-label d-block">Evidencia (opcional)</span>
            <app-selector-archivos [(archivos)]="archivos" />
          </div>
        </div>
      </div>
      <div class="card-footer bg-white d-flex justify-content-end gap-2">
        <button type="button" class="btn btn-outline-secondary" (click)="reiniciar()" [disabled]="enviando()">Limpiar</button>
        <button type="submit" class="btn btn-primary" [disabled]="enviando()">
          @if (enviando()) {
            <span class="spinner-border spinner-border-sm me-1"></span> Enviando...
          } @else {
            <i class="bi bi-send"></i> Enviar reporte
          }
        </button>
      </div>
    </form>
  `,
})
export class NuevoReporte implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly reportes = inject(ReportesService);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);
  private readonly selector = viewChild(SelectorArchivos);

  readonly catalogos = signal<Catalogos | null>(null);
  readonly areas = signal<Area[]>([]);
  readonly cargandoAreas = signal(false);
  readonly enviando = signal(false);
  readonly archivos = signal<File[]>([]);
  /** Errores de validación devueltos por el servidor. */
  readonly erroresServidor = signal<Record<string, string>>({});
  protected readonly String = String;

  readonly form = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(150)]],
    edificio_id: ['', Validators.required],
    area_id: ['', Validators.required],
    categoria_id: ['', Validators.required],
    prioridad_id: ['', Validators.required],
    descripcion: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(5000)]],
  });

  async ngOnInit(): Promise<void> {
    try {
      const catalogos = await this.reportes.obtenerCatalogos(true);
      this.catalogos.set(catalogos);
      const media = catalogos.prioridades.find((p) => p.nivel === 2) ?? catalogos.prioridades[0];
      if (media) this.form.controls.prioridad_id.setValue(String(media.id));
    } catch (e) {
      this.notificacion.error(e, 'No se pudieron cargar los catálogos');
    }
  }

  /** Al seleccionar un edificio, carga sus áreas. */
  async cargarAreas(): Promise<void> {
    this.form.controls.area_id.setValue('');
    this.areas.set([]);
    const edificio = this.form.controls.edificio_id.value;
    if (!edificio) return;
    this.cargandoAreas.set(true);
    try {
      this.areas.set(await this.reportes.areas(edificio));
    } catch (e) {
      this.notificacion.error(e, 'No se pudieron cargar las áreas');
    } finally {
      this.cargandoAreas.set(false);
    }
  }

  error(campo: 'titulo' | 'edificio_id' | 'area_id' | 'categoria_id' | 'prioridad_id' | 'descripcion'): string {
    const servidor = this.erroresServidor()[campo];
    if (servidor) return servidor;
    const c = this.form.controls[campo];
    if (!c.invalid || !(c.touched || c.dirty)) return '';
    if (c.errors?.['required']) return 'Este campo es obligatorio.';
    if (c.errors?.['minlength']) return `Escriba al menos ${c.errors['minlength'].requiredLength} caracteres.`;
    if (c.errors?.['maxlength']) return 'El texto es demasiado largo.';
    return 'Valor no válido.';
  }

  async guardar(): Promise<void> {
    this.erroresServidor.set({});
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notificacion.info('Complete los campos obligatorios.');
      return;
    }

    // FormData: campos de texto y archivos en una sola solicitud multipart.
    const datos = new FormData();
    for (const [clave, valor] of Object.entries(this.form.getRawValue())) {
      datos.append(clave, valor.trim());
    }
    this.archivos().forEach((archivo) => datos.append('evidencias[]', archivo, archivo.name));

    this.enviando.set(true);
    try {
      const r = await this.reportes.crear(datos);
      await this.notificacion.alerta(
        'Reporte registrado',
        `Su folio es <strong class="font-monospace">${r.data.folio}</strong>.<br>Estado: <strong>${r.data.estado}</strong>.`,
      );
      await this.router.navigate(['/reportes', r.data.id]);
    } catch (e) {
      if (e instanceof ErrorApi) this.erroresServidor.set(e.errores);
      this.notificacion.error(e, 'No se pudo registrar el reporte');
    } finally {
      this.enviando.set(false);
    }
  }

  reiniciar(): void {
    const prioridad = this.form.controls.prioridad_id.value;
    this.form.reset({ prioridad_id: prioridad });
    this.areas.set([]);
    this.selector()?.limpiar();
    this.erroresServidor.set({});
  }
}
