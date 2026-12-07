import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Catalogos, FiltrosReporte, Reporte } from '../../core/modelos';
import { NotificacionService } from '../../core/notificacion.service';
import { ReportesService } from '../../core/reportes.service';
import { Encabezado } from '../../shared/encabezado';
import { FiltrosReportes } from '../../shared/filtros-reportes';
import { AccionTabla, TablaDatos } from '../../shared/tabla-datos';
import { columnasReportes } from '../columnas';

/** Reportes asignados al personal de atención, con filtros. */
@Component({
  selector: 'app-reportes-asignados',
  imports: [Encabezado, FiltrosReportes, TablaDatos],
  template: `
    <app-encabezado titulo="Reportes asignados" descripcion="Casos que tiene a su cargo. Abra un reporte para consultar evidencias y registrar acciones." icono="tools">
      <div class="form-check form-switch align-self-center">
        <input class="form-check-input" type="checkbox" role="switch" id="soloAbiertos" [checked]="soloAbiertos()" (change)="alternarAbiertos()" />
        <label class="form-check-label" for="soloAbiertos">Solo abiertos</label>
      </div>
    </app-encabezado>

    <app-filtros-reportes [catalogos]="catalogos()" (filtrar)="filtrar($event)" />

    <div class="card">
      <div class="card-body">
        <app-tabla-datos [columnas]="columnas" [datos]="reportes()" [orden]="[[4, 'desc']]" (accion)="alAccion($event)" />
      </div>
    </div>
  `,
})
export class ReportesAsignados implements OnInit {
  private readonly servicio = inject(ReportesService);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);

  readonly catalogos = signal<Catalogos | null>(null);
  readonly reportes = signal<Reporte[]>([]);
  readonly soloAbiertos = signal(true);
  readonly columnas = columnasReportes({ reportante: true });
  private filtros: FiltrosReporte = {};

  async ngOnInit(): Promise<void> {
    this.servicio.obtenerCatalogos().then((c) => this.catalogos.set(c)).catch((e) => this.notificacion.error(e));
    await this.cargar();
  }

  filtrar(filtros: FiltrosReporte): void {
    this.filtros = filtros;
    void this.cargar();
  }

  alternarAbiertos(): void {
    this.soloAbiertos.update((v) => !v);
    void this.cargar();
  }

  async cargar(): Promise<void> {
    try {
      const params = { ...this.filtros, ...(this.soloAbiertos() && !this.filtros.estado_id ? { abiertos: '1' } : {}) };
      this.reportes.set(await this.servicio.listar('asignados', params));
    } catch (e) {
      this.notificacion.error(e);
    }
  }

  alAccion(e: AccionTabla): void {
    if (e.accion === 'ver') void this.router.navigate(['/reportes', e.id]);
  }
}
