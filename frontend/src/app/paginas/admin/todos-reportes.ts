import { Component, ElementRef, OnDestroy, OnInit, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Modal } from 'bootstrap';
import { Catalogos, FiltrosReporte, Reporte, Responsable } from '../../core/modelos';
import { NotificacionService } from '../../core/notificacion.service';
import { ReportesService } from '../../core/reportes.service';
import { Encabezado } from '../../shared/encabezado';
import { FiltrosReportes } from '../../shared/filtros-reportes';
import { AccionTabla, TablaDatos } from '../../shared/tabla-datos';
import { columnasReportes } from '../columnas';

/** Listado administrativo de reportes con DataTables, filtros y asignación. */
@Component({
  selector: 'app-todos-reportes',
  imports: [FormsModule, Encabezado, FiltrosReportes, TablaDatos],
  template: `
    <app-encabezado titulo="Todos los reportes" descripcion="Busque, filtre y asigne responsables a los reportes de la institución." icono="clipboard-data">
      <button class="btn btn-outline-primary" (click)="cargar()"><i class="bi bi-arrow-clockwise"></i> Actualizar</button>
    </app-encabezado>

    <app-filtros-reportes #filtros [catalogos]="catalogos()" [responsables]="responsables()" [mostrarResponsable]="true" (filtrar)="filtrar($event)" />

    <div class="card">
      <div class="card-body">
        <app-tabla-datos
          [columnas]="columnas"
          [datos]="reportes()"
          [exportar]="true"
          tituloExportacion="Listado de reportes"
          [mensajeExportacion]="mensajeFiltros()"
          [orden]="[[8, 'desc']]"
          (accion)="alAccion($event)"
        />
      </div>
    </div>

    <!-- Ventana de asignación -->
    <div class="modal fade" #modalAsignar tabindex="-1" aria-labelledby="tituloAsignar" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <form class="modal-content" (ngSubmit)="asignar()">
          <div class="modal-header">
            <h2 class="modal-title h5" id="tituloAsignar">Asignar responsable</h2>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button>
          </div>
          <div class="modal-body">
            @if (seleccionado(); as r) {
              <p class="mb-3"><span class="font-monospace">{{ r.folio }}</span> · <strong>{{ r.titulo }}</strong><br />
                <small class="text-body-secondary">{{ r.edificio }} · {{ r.area }} · Responsable actual: {{ r.tecnico ?? 'sin asignar' }}</small></p>
            }
            <label for="responsable" class="form-label requerido">Personal de atención</label>
            <select id="responsable" name="responsable" class="form-select mb-3" [(ngModel)]="tecnicoId">
              <option [ngValue]="null">Seleccione...</option>
              @for (t of responsables(); track t.id) {
                <option [ngValue]="t.id" [disabled]="t.id === seleccionado()?.tecnico_id">{{ t.nombre }} · {{ t.abiertos }} abiertos</option>
              }
            </select>
            <label for="notas" class="form-label">Indicaciones</label>
            <textarea id="notas" name="notas" class="form-control" rows="2" maxlength="255" [(ngModel)]="notas"></textarea>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
            <button type="submit" class="btn btn-primary" [disabled]="!tecnicoId || enviando()"><i class="bi bi-person-check"></i> Asignar</button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class TodosReportes implements OnInit, OnDestroy {
  private readonly servicio = inject(ReportesService);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);
  private readonly modalRef = viewChild.required<ElementRef<HTMLElement>>('modalAsignar');
  private readonly filtrosRef = viewChild.required<FiltrosReportes>('filtros');

  readonly catalogos = signal<Catalogos | null>(null);
  readonly responsables = signal<Responsable[]>([]);
  readonly reportes = signal<Reporte[]>([]);
  readonly seleccionado = signal<Reporte | null>(null);
  readonly mensajeFiltros = signal('Filtros: ninguno (todos los reportes)');
  readonly enviando = signal(false);
  readonly columnas = columnasReportes({ reportante: true, responsable: true, asignar: true });

  tecnicoId: number | null = null;
  notas = '';
  private filtros: FiltrosReporte = {};
  private modal?: Modal;

  async ngOnInit(): Promise<void> {
    this.servicio.obtenerCatalogos().then((c) => this.catalogos.set(c)).catch((e) => this.notificacion.error(e));
    this.cargarResponsables();
    await this.cargar();
  }

  ngOnDestroy(): void {
    this.modal?.dispose();
  }

  private cargarResponsables(): void {
    this.servicio.responsables().then((r) => this.responsables.set(r)).catch(() => undefined);
  }

  filtrar(filtros: FiltrosReporte): void {
    this.filtros = filtros;
    this.mensajeFiltros.set(this.filtrosRef().descripcion());
    void this.cargar();
  }

  async cargar(): Promise<void> {
    try {
      this.reportes.set(await this.servicio.listar('todos', this.filtros));
    } catch (e) {
      this.notificacion.error(e);
    }
  }

  alAccion(e: AccionTabla): void {
    if (e.accion === 'ver') {
      void this.router.navigate(['/reportes', e.id]);
    } else if (e.accion === 'asignar') {
      this.seleccionado.set(this.reportes().find((r) => r.id === e.id) ?? null);
      this.tecnicoId = null;
      this.notas = '';
      this.modal ??= new Modal(this.modalRef().nativeElement);
      this.modal.show();
    }
  }

  async asignar(): Promise<void> {
    const r = this.seleccionado();
    if (!r || !this.tecnicoId) return;
    this.enviando.set(true);
    try {
      const respuesta = await this.servicio.asignar(r.id, this.tecnicoId, this.notas);
      this.modal?.hide();
      this.notificacion.exito(`${r.folio}: ${respuesta.mensaje ?? 'Responsable asignado.'}`);
      this.cargarResponsables();
      await this.cargar();
    } catch (e) {
      this.notificacion.error(e);
    } finally {
      this.enviando.set(false);
    }
  }
}
