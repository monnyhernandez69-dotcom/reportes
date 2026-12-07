import { Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { fmtFechaHora } from '../../core/formato';
import { Catalogos, FiltrosReporte, Informe, Responsable } from '../../core/modelos';
import { NotificacionService } from '../../core/notificacion.service';
import { ReportesService } from '../../core/reportes.service';
import { Encabezado } from '../../shared/encabezado';
import { FiltrosReportes } from '../../shared/filtros-reportes';
import { COLORES_BS, Grafica, PALETA, SerieGrafica } from '../../shared/grafica';
import { AccionTabla, TablaDatos } from '../../shared/tabla-datos';
import { TarjetaDato } from '../../shared/tarjeta-dato';
import { columnasReportes } from '../columnas';

/**
 * Informes: el administrador aplica filtros, la API devuelve el conjunto filtrado
 * y la exportación a Excel/PDF incluye exactamente esas filas y la descripción de los filtros.
 */
@Component({
  selector: 'app-informes',
  imports: [Encabezado, FiltrosReportes, TablaDatos, Grafica, TarjetaDato],
  template: `
    <app-encabezado titulo="Informes" descripcion="Aplique filtros y exporte el resultado a Excel o PDF con los botones de la tabla." icono="file-earmark-bar-graph" />

    <app-filtros-reportes #filtros [catalogos]="catalogos()" [responsables]="responsables()" [mostrarResponsable]="true" (filtrar)="generar($event)" />

    @if (informe(); as inf) {
      <div class="alert alert-light border small d-flex flex-wrap justify-content-between gap-2">
        <span><i class="bi bi-funnel me-1"></i>{{ descripcionFiltros() }}</span>
        <span class="text-body-secondary">Generado: {{ fecha(inf.generado) }}</span>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-6 col-lg-3"><app-tarjeta-dato titulo="Reportes en el informe" [valor]="inf.filas.length" icono="collection" color="dark" /></div>
        <div class="col-6 col-lg-3"><app-tarjeta-dato titulo="Abiertos" [valor]="abiertos()" icono="folder2-open" color="primary" /></div>
        <div class="col-6 col-lg-3"><app-tarjeta-dato titulo="Solucionados" [valor]="solucionados()" icono="check-circle" color="success" /></div>
        <div class="col-6 col-lg-3"><app-tarjeta-dato titulo="Sin asignar" [valor]="sinAsignar()" icono="person-exclamation" color="warning" /></div>
      </div>

      <div class="row g-4 mb-4">
        <div class="col-lg-5">
          <div class="card h-100">
            <div class="card-header">Por estado</div>
            <div class="card-body"><app-grafica tipo="doughnut" [etiquetas]="graficas().estados" [series]="graficas().serieEstados" [alto]="240" /></div>
          </div>
        </div>
        <div class="col-lg-7">
          <div class="card h-100">
            <div class="card-header">Por categoría</div>
            <div class="card-body"><app-grafica tipo="bar" [leyenda]="false" [etiquetas]="graficas().categorias" [series]="graficas().serieCategorias" [alto]="240" /></div>
          </div>
        </div>
      </div>
    }

    <div class="card">
      <div class="card-header d-flex justify-content-between">
        <span><i class="bi bi-table me-1"></i> Detalle</span>
        <span class="small text-body-secondary">Use «Excel» o «PDF» para exportar las filas filtradas</span>
      </div>
      <div class="card-body">
        <app-tabla-datos
          [columnas]="columnas"
          [datos]="informe()?.filas ?? []"
          [exportar]="true"
          tituloExportacion="Informe de reportes institucionales"
          [mensajeExportacion]="descripcionFiltros() + ' · Generado: ' + fecha(informe()?.generado)"
          [orden]="[[8, 'desc']]"
          [porPagina]="25"
          (accion)="alAccion($event)"
        />
      </div>
    </div>
  `,
})
export class Informes implements OnInit {
  private readonly servicio = inject(ReportesService);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);
  private readonly filtrosRef = viewChild.required<FiltrosReportes>('filtros');

  readonly catalogos = signal<Catalogos | null>(null);
  readonly responsables = signal<Responsable[]>([]);
  readonly informe = signal<Informe | null>(null);
  readonly descripcionFiltros = signal('Filtros: ninguno (todos los reportes)');
  readonly columnas = columnasReportes({ reportante: true, responsable: true });
  protected readonly fecha = fmtFechaHora;

  readonly abiertos = computed(() => (this.informe()?.filas ?? []).filter((r) => !r.estado_final).length);
  readonly solucionados = computed(() => (this.informe()?.filas ?? []).filter((r) => r.estado_clave === 'solucionado').length);
  readonly sinAsignar = computed(() => (this.informe()?.filas ?? []).filter((r) => !r.tecnico_id && !r.estado_final).length);

  readonly graficas = computed(() => {
    const inf = this.informe();
    const colorEstado = (nombre: string) => {
      const color = this.catalogos()?.estados.find((e) => e.nombre === nombre)?.color;
      return COLORES_BS[color ?? ''] ?? PALETA[0];
    };
    return {
      estados: (inf?.por_estado ?? []).map((x) => x.nombre),
      serieEstados: [{ etiqueta: 'Reportes', datos: (inf?.por_estado ?? []).map((x) => x.total), colores: (inf?.por_estado ?? []).map((x) => colorEstado(x.nombre)) }] as SerieGrafica[],
      categorias: (inf?.por_categoria ?? []).map((x) => x.nombre),
      serieCategorias: [{ etiqueta: 'Reportes', datos: (inf?.por_categoria ?? []).map((x) => x.total) }] as SerieGrafica[],
    };
  });

  async ngOnInit(): Promise<void> {
    this.servicio.responsables().then((r) => this.responsables.set(r)).catch(() => undefined);
    try {
      this.catalogos.set(await this.servicio.obtenerCatalogos());
    } catch (e) {
      this.notificacion.error(e);
    }
    await this.generar({});
  }

  async generar(filtros: FiltrosReporte): Promise<void> {
    try {
      this.informe.set(await this.servicio.informe(filtros));
      this.descripcionFiltros.set(this.filtrosRef().descripcion());
    } catch (e) {
      this.notificacion.error(e);
    }
  }

  alAccion(e: AccionTabla): void {
    if (e.accion === 'ver') void this.router.navigate(['/reportes', e.id]);
  }
}
