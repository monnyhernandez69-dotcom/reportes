import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { fmtFecha } from '../../core/formato';
import { Estado, Reporte } from '../../core/modelos';
import { NotificacionService } from '../../core/notificacion.service';
import { ReportesService } from '../../core/reportes.service';
import { Encabezado } from '../../shared/encabezado';
import { Etiqueta } from '../../shared/etiqueta';

/** Listado de los reportes propios. La API solo devuelve los del usuario en sesión. */
@Component({
  selector: 'app-mis-reportes',
  imports: [FormsModule, RouterLink, Encabezado, Etiqueta],
  template: `
    <app-encabezado titulo="Mis reportes" descripcion="Consulte el estado y el historial de las fallas que reportó." icono="card-list">
      <a routerLink="/reportes/nuevo" class="btn btn-primary"><i class="bi bi-plus-circle"></i> Nuevo reporte</a>
    </app-encabezado>

    <div class="card mb-3">
      <div class="card-body row g-2">
        <div class="col-md-7">
          <label class="visually-hidden" for="buscar">Buscar</label>
          <div class="input-group">
            <span class="input-group-text"><i class="bi bi-search"></i></span>
            <input id="buscar" class="form-control" placeholder="Buscar por folio, título o lugar" [ngModel]="texto()" (ngModelChange)="texto.set($event)" />
          </div>
        </div>
        <div class="col-md-5">
          <label class="visually-hidden" for="estado">Estado</label>
          <select id="estado" class="form-select" [ngModel]="estado()" (ngModelChange)="estado.set($event)">
            <option value="">Todos los estados</option>
            @for (e of estados(); track e.id) {
              <option [value]="e.id">{{ e.nombre }}</option>
            }
          </select>
        </div>
      </div>
    </div>

    <div class="card">
      @if (cargando()) {
        <div class="card-body text-center py-5"><div class="spinner-border text-primary"></div></div>
      } @else if (filtrados().length) {
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>Folio</th>
                <th>Título</th>
                <th class="d-none d-lg-table-cell">Ubicación</th>
                <th class="d-none d-md-table-cell">Categoría</th>
                <th>Prioridad</th>
                <th>Estado</th>
                <th class="d-none d-md-table-cell">Fecha</th>
                <th><span class="visually-hidden">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              @for (r of filtrados(); track r.id) {
                <tr>
                  <td class="font-monospace small text-nowrap">{{ r.folio }}</td>
                  <td>{{ r.titulo }}</td>
                  <td class="d-none d-lg-table-cell small">{{ r.edificio }}<br /><span class="text-body-secondary">{{ r.area }}</span></td>
                  <td class="d-none d-md-table-cell small">{{ r.categoria }}</td>
                  <td><app-etiqueta [texto]="r.prioridad" [color]="r.prioridad_color" /></td>
                  <td><app-etiqueta [texto]="r.estado" [color]="r.estado_color" /></td>
                  <td class="d-none d-md-table-cell small text-nowrap">{{ fecha(r.created_at) }}</td>
                  <td class="text-end"><a class="btn btn-sm btn-outline-primary text-nowrap" [routerLink]="['/reportes', r.id]"><i class="bi bi-eye"></i> Ver</a></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="card-footer bg-white small text-body-secondary">{{ filtrados().length }} de {{ reportes().length }} reportes</div>
      } @else {
        <div class="card-body text-center text-body-secondary py-5">
          <i class="bi bi-inbox fs-1 d-block mb-2"></i>
          {{ reportes().length ? 'Ningún reporte coincide con la búsqueda.' : 'Aún no ha registrado reportes.' }}
        </div>
      }
    </div>
  `,
})
export class MisReportes implements OnInit {
  private readonly servicio = inject(ReportesService);
  private readonly notificacion = inject(NotificacionService);

  readonly reportes = signal<Reporte[]>([]);
  readonly estados = signal<Estado[]>([]);
  readonly cargando = signal(true);
  readonly texto = signal('');
  readonly estado = signal('');
  protected readonly fecha = fmtFecha;

  readonly filtrados = computed(() => {
    const t = this.texto().trim().toLowerCase();
    const e = this.estado();
    return this.reportes().filter(
      (r) =>
        (!e || String(r.estado_id) === e) &&
        (!t || [r.folio, r.titulo, r.edificio, r.area, r.categoria].some((x) => x.toLowerCase().includes(t))),
    );
  });

  async ngOnInit(): Promise<void> {
    try {
      const [reportes, catalogos] = await Promise.all([this.servicio.listar('propios'), this.servicio.obtenerCatalogos()]);
      this.reportes.set(reportes);
      this.estados.set(catalogos.estados);
    } catch (e) {
      this.notificacion.error(e);
    } finally {
      this.cargando.set(false);
    }
  }
}
