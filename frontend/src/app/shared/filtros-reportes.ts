import { Component, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { fmtFecha } from '../core/formato';
import { Area, Catalogos, FiltrosReporte, Responsable } from '../core/modelos';
import { ReportesService } from '../core/reportes.service';

/**
 * Filtros reutilizables de reportes (atención, administración e informes).
 * Al elegir un edificio carga sus áreas.
 */
@Component({
  selector: 'app-filtros-reportes',
  imports: [ReactiveFormsModule],
  template: `
    <form class="card mb-3 no-imprimir" [formGroup]="form" (ngSubmit)="aplicar()">
      <div class="card-body">
        <div class="row g-2 align-items-end">
          <div class="col-12 col-md-6 col-xl-3">
            <label class="form-label small mb-1" for="f-q">Buscar</label>
            <input id="f-q" class="form-control form-control-sm" formControlName="q" placeholder="Folio, título o descripción" />
          </div>
          <div class="col-6 col-md-3 col-xl-2">
            <label class="form-label small mb-1" for="f-estado">Estado</label>
            <select id="f-estado" class="form-select form-select-sm" formControlName="estado_id">
              <option value="">Todos</option>
              @for (e of catalogos()?.estados ?? []; track e.id) {
                <option [value]="e.id">{{ e.nombre }}</option>
              }
            </select>
          </div>
          <div class="col-6 col-md-3 col-xl-2">
            <label class="form-label small mb-1" for="f-prioridad">Prioridad</label>
            <select id="f-prioridad" class="form-select form-select-sm" formControlName="prioridad_id">
              <option value="">Todas</option>
              @for (p of catalogos()?.prioridades ?? []; track p.id) {
                <option [value]="p.id">{{ p.nombre }}</option>
              }
            </select>
          </div>
          <div class="col-6 col-md-4 col-xl-2">
            <label class="form-label small mb-1" for="f-categoria">Categoría</label>
            <select id="f-categoria" class="form-select form-select-sm" formControlName="categoria_id">
              <option value="">Todas</option>
              @for (c of catalogos()?.categorias ?? []; track c.id) {
                <option [value]="c.id">{{ c.nombre }}</option>
              }
            </select>
          </div>
          <div class="col-6 col-md-4 col-xl-3">
            <label class="form-label small mb-1" for="f-edificio">Edificio</label>
            <select id="f-edificio" class="form-select form-select-sm" formControlName="edificio_id" (change)="cambiarEdificio()">
              <option value="">Todos</option>
              @for (e of catalogos()?.edificios ?? []; track e.id) {
                <option [value]="e.id">{{ e.nombre }}</option>
              }
            </select>
          </div>
          <div class="col-6 col-md-4 col-xl-3">
            <label class="form-label small mb-1" for="f-area">Área</label>
            <select id="f-area" class="form-select form-select-sm" formControlName="area_id">
              <option value="">{{ form.value.edificio_id ? 'Todas' : 'Elija un edificio' }}</option>
              @for (a of areas(); track a.id) {
                <option [value]="a.id">{{ a.nombre }}</option>
              }
            </select>
          </div>
          @if (mostrarResponsable()) {
            <div class="col-6 col-md-4 col-xl-3">
              <label class="form-label small mb-1" for="f-tecnico">Responsable</label>
              <select id="f-tecnico" class="form-select form-select-sm" formControlName="tecnico_id">
                <option value="">Todos</option>
                <option value="sin">Sin asignar</option>
                @for (r of responsables(); track r.id) {
                  <option [value]="r.id">{{ r.nombre }}</option>
                }
              </select>
            </div>
          }
          <div class="col-6 col-md-4 col-xl-2">
            <label class="form-label small mb-1" for="f-desde">Desde</label>
            <input id="f-desde" type="date" class="form-control form-control-sm" formControlName="desde" />
          </div>
          <div class="col-6 col-md-4 col-xl-2">
            <label class="form-label small mb-1" for="f-hasta">Hasta</label>
            <input id="f-hasta" type="date" class="form-control form-control-sm" formControlName="hasta" />
          </div>
          <div class="col-12 col-xl d-flex gap-2 justify-content-end">
            <button type="button" class="btn btn-sm btn-outline-secondary" (click)="limpiar()"><i class="bi bi-eraser"></i> Limpiar</button>
            <button type="submit" class="btn btn-sm btn-primary"><i class="bi bi-funnel"></i> Filtrar</button>
          </div>
        </div>
      </div>
    </form>
  `,
})
export class FiltrosReportes {
  private readonly fb = inject(FormBuilder);
  private readonly reportes = inject(ReportesService);

  readonly catalogos = input<Catalogos | null>(null);
  readonly responsables = input<Responsable[]>([]);
  readonly mostrarResponsable = input(false);
  readonly filtrar = output<FiltrosReporte>();
  readonly areas = signal<Area[]>([]);

  readonly form = this.fb.nonNullable.group({
    q: '',
    estado_id: '',
    prioridad_id: '',
    categoria_id: '',
    edificio_id: '',
    area_id: '',
    tecnico_id: '',
    desde: '',
    hasta: '',
  });

  async cambiarEdificio(): Promise<void> {
    this.form.controls.area_id.setValue('');
    const id = this.form.controls.edificio_id.value;
    this.areas.set(id ? await this.reportes.areas(id) : []);
  }

  aplicar(): void {
    const valores = this.form.getRawValue();
    const filtros: FiltrosReporte = {};
    for (const [k, v] of Object.entries(valores)) {
      if (v !== '') (filtros as Record<string, string>)[k] = v.trim();
    }
    this.filtrar.emit(filtros);
  }

  limpiar(): void {
    this.form.reset();
    this.areas.set([]);
    this.aplicar();
  }

  /** Texto legible de los filtros aplicados (se incluye en las exportaciones). */
  descripcion(): string {
    const v = this.form.getRawValue();
    const c = this.catalogos();
    const nombre = (lista: { id: number; nombre: string }[] | undefined, id: string) => lista?.find((x) => String(x.id) === id)?.nombre ?? id;
    const partes: string[] = [];
    if (v.q) partes.push(`Búsqueda: "${v.q}"`);
    if (v.estado_id) partes.push(`Estado: ${nombre(c?.estados, v.estado_id)}`);
    if (v.prioridad_id) partes.push(`Prioridad: ${nombre(c?.prioridades, v.prioridad_id)}`);
    if (v.categoria_id) partes.push(`Categoría: ${nombre(c?.categorias, v.categoria_id)}`);
    if (v.edificio_id) partes.push(`Edificio: ${nombre(c?.edificios, v.edificio_id)}`);
    if (v.area_id) partes.push(`Área: ${nombre(this.areas(), v.area_id)}`);
    if (v.tecnico_id) partes.push(`Responsable: ${v.tecnico_id === 'sin' ? 'Sin asignar' : nombre(this.responsables(), v.tecnico_id)}`);
    if (v.desde) partes.push(`Desde: ${fmtFecha(v.desde)}`);
    if (v.hasta) partes.push(`Hasta: ${fmtFecha(v.hasta)}`);
    return partes.length ? `Filtros: ${partes.join(' · ')}` : 'Filtros: ninguno (todos los reportes)';
  }
}
