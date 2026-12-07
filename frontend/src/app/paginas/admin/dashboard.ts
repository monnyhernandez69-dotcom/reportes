import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../core/admin.service';
import { Dashboard } from '../../core/modelos';
import { NotificacionService } from '../../core/notificacion.service';
import { Encabezado } from '../../shared/encabezado';
import { COLORES_BS, Grafica, SerieGrafica } from '../../shared/grafica';
import { TarjetaDato } from '../../shared/tarjeta-dato';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** Dashboard del administrador: conteos y gráficas. */
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, Encabezado, TarjetaDato, Grafica],
  template: `
    <app-encabezado titulo="Dashboard" descripcion="Panorama general de la atención de fallas en la institución." icono="speedometer2">
      <button class="btn btn-outline-primary" (click)="cargar()"><i class="bi bi-arrow-clockwise"></i> Actualizar</button>
      <a routerLink="/admin/reportes" class="btn btn-primary"><i class="bi bi-clipboard-data"></i> Ver reportes</a>
    </app-encabezado>

    @if (datos(); as d) {
      <div class="rejilla-datos mb-4">
        <app-tarjeta-dato titulo="Total de reportes" [valor]="d.totales.total" icono="collection" color="dark" />
        <app-tarjeta-dato titulo="Abiertos" [valor]="d.totales.abiertos" icono="folder2-open" color="primary" />
        <app-tarjeta-dato titulo="Pendientes" [valor]="d.totales.pendientes" icono="hourglass-split" color="secondary" />
        <app-tarjeta-dato titulo="Sin asignar" [valor]="d.totales.sin_asignar" icono="person-exclamation" color="warning" />
        <app-tarjeta-dato titulo="Solucionados" [valor]="d.totales.solucionados" icono="check-circle" color="success" />
        <app-tarjeta-dato titulo="Tiempo promedio de solución" [valor]="d.totales.horas_promedio !== null ? d.totales.horas_promedio + ' h' : '—'" icono="stopwatch" color="info" />
      </div>

      <div class="row g-4">
        <div class="col-lg-5">
          <div class="card h-100">
            <div class="card-header">Reportes por estado</div>
            <div class="card-body">
              <app-grafica tipo="doughnut" [etiquetas]="g().estados" [series]="serieEstados()" [alto]="280" descripcion="Reportes por estado" />
            </div>
          </div>
        </div>
        <div class="col-lg-7">
          <div class="card h-100">
            <div class="card-header">Registrados y solucionados por mes</div>
            <div class="card-body">
              <app-grafica tipo="bar" [etiquetas]="mesesEtiquetas()" [series]="serieMensual()" [alto]="280" descripcion="Reportes por mes" />
            </div>
          </div>
        </div>
        <div class="col-lg-6">
          <div class="card h-100">
            <div class="card-header">Reportes por categoría</div>
            <div class="card-body">
              <app-grafica tipo="bar" [horizontal]="true" [leyenda]="false" [etiquetas]="g().categorias"
                [series]="g().serieCategorias" [alto]="300" descripcion="Reportes por categoría" />
            </div>
          </div>
        </div>
        <div class="col-lg-6">
          <div class="card h-100">
            <div class="card-header">Reportes por edificio</div>
            <div class="card-body">
              <app-grafica tipo="bar" [horizontal]="true" [leyenda]="false" [etiquetas]="g().edificios"
                [series]="g().serieEdificios" [alto]="300" descripcion="Reportes por edificio" />
            </div>
          </div>
        </div>
        <div class="col-lg-5">
          <div class="card h-100">
            <div class="card-header">Reportes por prioridad</div>
            <div class="card-body">
              <app-grafica tipo="pie" [etiquetas]="g().prioridades" [series]="seriePrioridades()" [alto]="240" descripcion="Reportes por prioridad" />
            </div>
          </div>
        </div>
        <div class="col-lg-7">
          <div class="card h-100">
            <div class="card-header">Carga del personal de atención</div>
            <div class="table-responsive">
              <table class="table mb-0 align-middle">
                <thead class="table-light"><tr><th>Responsable</th><th class="text-end">Abiertos</th><th class="text-end">Solucionados</th></tr></thead>
                <tbody>
                  @for (t of d.por_tecnico; track t.nombre) {
                    <tr>
                      <td>{{ t.nombre }}</td>
                      <td class="text-end"><span class="badge text-bg-primary">{{ t.abiertos }}</span></td>
                      <td class="text-end"><span class="badge text-bg-success">{{ t.solucionados }}</span></td>
                    </tr>
                  } @empty {
                    <tr><td colspan="3" class="text-center text-body-secondary">Sin asignaciones.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    } @else {
      <div class="text-center py-5"><div class="spinner-border text-primary"></div></div>
    }
  `,
})
export class DashboardAdmin implements OnInit {
  private readonly admin = inject(AdminService);
  private readonly notificacion = inject(NotificacionService);

  readonly datos = signal<Dashboard | null>(null);

  /** Etiquetas y series derivadas (se recalculan solo cuando cambian los datos). */
  readonly g = computed(() => {
    const d = this.datos();
    return {
      estados: this.nombres(d?.por_estado ?? []),
      prioridades: this.nombres(d?.por_prioridad ?? []),
      categorias: this.nombres(d?.por_categoria ?? []),
      edificios: this.nombres(d?.por_edificio ?? []),
      serieCategorias: [{ etiqueta: 'Reportes', datos: this.totales(d?.por_categoria ?? []) }] as SerieGrafica[],
      serieEdificios: [{ etiqueta: 'Reportes', datos: this.totales(d?.por_edificio ?? []), colores: '#2e86c1' }] as SerieGrafica[],
    };
  });

  readonly serieEstados = computed<SerieGrafica[]>(() => {
    const d = this.datos();
    return d ? [{ etiqueta: 'Reportes', datos: this.totales(d.por_estado), colores: d.por_estado.map((e) => COLORES_BS[e.color ?? ''] ?? '#999') }] : [];
  });

  readonly seriePrioridades = computed<SerieGrafica[]>(() => {
    const d = this.datos();
    return d ? [{ etiqueta: 'Reportes', datos: this.totales(d.por_prioridad), colores: d.por_prioridad.map((e) => COLORES_BS[e.color ?? ''] ?? '#999') }] : [];
  });

  readonly mesesEtiquetas = computed(() =>
    (this.datos()?.mensual ?? []).map((m) => {
      const [anio, mes] = m.mes.split('-');
      return `${MESES[Number(mes) - 1]} ${anio}`;
    }),
  );

  readonly serieMensual = computed<SerieGrafica[]>(() => {
    const m = this.datos()?.mensual ?? [];
    return [
      { etiqueta: 'Registrados', datos: m.map((x) => Number(x.registrados)), colores: '#1f4e8c' },
      { etiqueta: 'Solucionados', datos: m.map((x) => Number(x.solucionados)), colores: '#1e8449' },
    ];
  });

  async ngOnInit(): Promise<void> {
    await this.cargar();
  }

  async cargar(): Promise<void> {
    try {
      this.datos.set(await this.admin.dashboard());
    } catch (e) {
      this.notificacion.error(e);
    }
  }

  nombres(lista: { nombre: string }[]): string[] {
    return lista.map((x) => x.nombre);
  }

  totales(lista: { total: number }[]): number[] {
    return lista.map((x) => Number(x.total));
  }
}
