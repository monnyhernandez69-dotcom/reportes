import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { badge, esc, fmtFechaHora } from '../../core/formato';
import { Reporte, SeguimientoPropio } from '../../core/modelos';
import { NotificacionService } from '../../core/notificacion.service';
import { ReportesService } from '../../core/reportes.service';
import { Encabezado } from '../../shared/encabezado';
import { Etiqueta } from '../../shared/etiqueta';
import { AccionTabla, ColumnaTabla, TablaDatos } from '../../shared/tabla-datos';
import { TarjetaDato } from '../../shared/tarjeta-dato';

/** Seguimiento: casos abiertos por atender y bitácora de acciones registradas. */
@Component({
  selector: 'app-seguimiento',
  imports: [RouterLink, Encabezado, Etiqueta, TablaDatos, TarjetaDato],
  template: `
    <app-encabezado titulo="Seguimiento" descripcion="Registre las acciones realizadas en sus casos y consulte su bitácora." icono="journal-check" />

    <div class="row g-3 mb-4">
      <div class="col-6 col-lg-3"><app-tarjeta-dato titulo="Casos abiertos" [valor]="abiertos().length" icono="folder2-open" color="primary" /></div>
      <div class="col-6 col-lg-3"><app-tarjeta-dato titulo="Urgentes / altos" [valor]="urgentes()" icono="exclamation-triangle" color="danger" /></div>
      <div class="col-6 col-lg-3"><app-tarjeta-dato titulo="Acciones registradas" [valor]="bitacora().length" icono="journal-text" color="success" /></div>
      <div class="col-6 col-lg-3"><app-tarjeta-dato titulo="Tiempo registrado" [valor]="horas() + ' h'" icono="stopwatch" color="info" /></div>
    </div>

    <div class="card mb-4">
      <div class="card-header"><i class="bi bi-folder2-open me-1"></i> Casos por atender</div>
      <div class="list-group list-group-flush">
        @for (r of abiertos(); track r.id) {
          <div class="list-group-item d-flex flex-wrap align-items-center gap-2">
            <span class="font-monospace small text-body-secondary">{{ r.folio }}</span>
            <span class="fw-medium flex-grow-1 min-w-0 text-truncate">{{ r.titulo }}</span>
            <span class="small text-body-secondary">{{ r.edificio }} · {{ r.area }}</span>
            <app-etiqueta [texto]="r.prioridad" [color]="r.prioridad_color" />
            <app-etiqueta [texto]="r.estado" [color]="r.estado_color" />
            <a class="btn btn-sm btn-success" [routerLink]="['/reportes', r.id]"><i class="bi bi-journal-plus"></i> Registrar acción</a>
          </div>
        } @empty {
          <div class="list-group-item text-center text-body-secondary py-4">No tiene casos abiertos. ¡Buen trabajo!</div>
        }
      </div>
    </div>

    <div class="card">
      <div class="card-header"><i class="bi bi-journal-text me-1"></i> Bitácora de acciones</div>
      <div class="card-body">
        <app-tabla-datos [columnas]="columnas" [datos]="bitacora()" [orden]="[[0, 'desc']]" (accion)="alAccion($event)" />
      </div>
    </div>
  `,
})
export class Seguimiento implements OnInit {
  private readonly servicio = inject(ReportesService);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);

  readonly abiertos = signal<Reporte[]>([]);
  readonly bitacora = signal<SeguimientoPropio[]>([]);
  readonly urgentes = computed(() => this.abiertos().filter((r) => r.prioridad_nivel >= 3).length);
  readonly horas = computed(() => (this.bitacora().reduce((t, s) => t + (s.minutos ?? 0), 0) / 60).toFixed(1));

  readonly columnas: ColumnaTabla[] = [
    { title: 'Fecha', data: 'created_at', className: 'text-nowrap small', render: (v: string, t: string) => (t === 'display' ? fmtFechaHora(v) : v) },
    { title: 'Folio', data: 'folio', className: 'font-monospace small', render: (v: string) => esc(v) },
    { title: 'Reporte', data: 'titulo', render: (v: string) => esc(v) },
    { title: 'Acción', data: 'accion', render: (v: string) => esc(v) },
    { title: 'Min.', data: 'minutos', defaultContent: '—' },
    { title: 'Evid.', data: 'evidencias' },
    {
      title: 'Estado actual',
      data: 'estado',
      render: (_: string, t: string, s: SeguimientoPropio) => (t === 'display' ? badge(s.estado, s.estado_color) : s.estado),
    },
    {
      title: '',
      data: 'reporte_id',
      responsivePriority: 1,
      orderable: false,
      className: 'text-end',
      render: (id: number) => `<button class="btn btn-sm btn-outline-primary" data-accion="ver" data-id="${id}" title="Ver reporte"><i class="bi bi-eye"></i></button>`,
    },
  ];

  async ngOnInit(): Promise<void> {
    try {
      const [abiertos, bitacora] = await Promise.all([
        this.servicio.listar('asignados', { abiertos: '1' }),
        this.servicio.misSeguimientos(),
      ]);
      this.abiertos.set([...abiertos].sort((a, b) => b.prioridad_nivel - a.prioridad_nivel));
      this.bitacora.set(bitacora);
    } catch (e) {
      this.notificacion.error(e);
    }
  }

  alAccion(e: AccionTabla): void {
    if (e.accion === 'ver') void this.router.navigate(['/reportes', e.id]);
  }
}
