import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { fmtFecha } from '../core/formato';
import { ResumenEstados } from '../core/modelos';
import { NotificacionService } from '../core/notificacion.service';
import { Ambito, ReportesService } from '../core/reportes.service';
import { Encabezado } from '../shared/encabezado';
import { Etiqueta } from '../shared/etiqueta';
import { TarjetaDato } from '../shared/tarjeta-dato';

const ICONOS: Record<string, string> = {
  pendiente: 'hourglass-split',
  asignado: 'person-check',
  en_proceso: 'gear',
  en_espera: 'pause-circle',
  solucionado: 'check-circle',
  cancelado: 'x-circle',
};

/** Inicio del reportante y del personal de atención. */
@Component({
  selector: 'app-inicio',
  imports: [RouterLink, Encabezado, TarjetaDato, Etiqueta],
  template: `
    <app-encabezado [titulo]="'Hola, ' + (auth.usuario()?.nombre ?? '')" [descripcion]="descripcion()" icono="house-door">
      @if (esAtencion()) {
        <a routerLink="/atencion/reportes" class="btn btn-primary"><i class="bi bi-tools"></i> Ver reportes asignados</a>
      } @else if (auth.puede('reportes.crear')) {
        <a routerLink="/reportes/nuevo" class="btn btn-primary"><i class="bi bi-plus-circle"></i> Reportar una falla</a>
      }
    </app-encabezado>

    @if (resumen(); as r) {
      <div class="rejilla-datos mb-4">
        <app-tarjeta-dato titulo="Total" [valor]="r.total" icono="collection" color="dark" />
        @for (e of r.por_estado; track e.id) {
          <app-tarjeta-dato [titulo]="e.nombre" [valor]="e.total" [icono]="icono(e.clave)" [color]="e.color" />
        }
      </div>

      <div class="card">
        <div class="card-header d-flex justify-content-between align-items-center">
          <span><i class="bi bi-clock-history me-1"></i> Actividad reciente</span>
          <a [routerLink]="esAtencion() ? '/atencion/reportes' : '/mis-reportes'" class="small">Ver todos</a>
        </div>
        @if (r.recientes.length) {
          <div class="list-group list-group-flush">
            @for (rep of r.recientes; track rep.id) {
              <a class="list-group-item list-group-item-action d-flex flex-wrap gap-2 align-items-center" [routerLink]="['/reportes', rep.id]">
                <span class="font-monospace small text-body-secondary">{{ rep.folio }}</span>
                <span class="fw-medium flex-grow-1 text-truncate min-w-0">{{ rep.titulo }}</span>
                <span class="small text-body-secondary d-none d-md-inline">{{ rep.edificio }} · {{ rep.area }}</span>
                <app-etiqueta [texto]="rep.prioridad" [color]="rep.prioridad_color" />
                <app-etiqueta [texto]="rep.estado" [color]="rep.estado_color" />
                <span class="small text-body-secondary">{{ fecha(rep.created_at) }}</span>
              </a>
            }
          </div>
        } @else {
          <div class="card-body text-center text-body-secondary py-5">
            <i class="bi bi-inbox fs-1 d-block mb-2"></i>
            {{ esAtencion() ? 'No tiene reportes asignados.' : 'Aún no ha registrado reportes.' }}
          </div>
        }
      </div>
    } @else {
      <div class="text-center py-5"><div class="spinner-border text-primary"></div></div>
    }
  `,
})
export class Inicio implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly reportes = inject(ReportesService);
  private readonly notificacion = inject(NotificacionService);

  readonly resumen = signal<ResumenEstados | null>(null);
  readonly esAtencion = computed(() => this.auth.puede('reportes.ver_asignados') && !this.auth.puede('reportes.ver_propios'));
  readonly descripcion = computed(() =>
    this.esAtencion() ? 'Resumen de los reportes que tiene asignados.' : 'Resumen de las fallas que ha reportado.',
  );
  protected readonly fecha = fmtFecha;

  async ngOnInit(): Promise<void> {
    const ambito: Ambito = this.esAtencion() ? 'asignados' : 'propios';
    try {
      this.resumen.set(await this.reportes.resumen(ambito));
    } catch (e) {
      this.notificacion.error(e);
    }
  }

  icono(clave: string): string {
    return ICONOS[clave] ?? 'circle';
  }
}
