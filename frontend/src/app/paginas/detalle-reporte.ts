import { Component, OnInit, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { fmtFechaHora, TIPOS_USUARIO } from '../core/formato';
import { Catalogos, DetalleReporte, Responsable } from '../core/modelos';
import { NotificacionService } from '../core/notificacion.service';
import { ReportesService } from '../core/reportes.service';
import { Etiqueta } from '../shared/etiqueta';
import { LineaTiempo } from '../shared/linea-tiempo';
import { ListaEvidencias } from '../shared/lista-evidencias';
import { SelectorArchivos } from '../shared/selector-archivos';

/**
 * Detalle de un reporte para los tres perfiles. Las acciones visibles dependen
 * de lo que la API informa en "acciones" según los permisos del usuario.
 */
@Component({
  selector: 'app-detalle-reporte',
  imports: [FormsModule, RouterLink, Etiqueta, LineaTiempo, ListaEvidencias, SelectorArchivos],
  template: `
    @if (detalle(); as d) {
      <div class="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
        <div class="min-w-0">
          <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
            <span class="font-monospace text-body-secondary">{{ d.reporte.folio }}</span>
            <app-etiqueta [texto]="d.reporte.estado" [color]="d.reporte.estado_color" [grande]="true" />
            <app-etiqueta [texto]="'Prioridad ' + d.reporte.prioridad" [color]="d.reporte.prioridad_color" />
          </div>
          <h1 class="h3 mb-0">{{ d.reporte.titulo }}</h1>
        </div>
        <div class="d-flex gap-2 no-imprimir">
          <button class="btn btn-outline-secondary" (click)="volver()"><i class="bi bi-arrow-left"></i> Volver</button>
          <button class="btn btn-outline-secondary" (click)="imprimir()" title="Imprimir"><i class="bi bi-printer"></i></button>
          <button class="btn btn-outline-primary" (click)="cargar()" title="Actualizar"><i class="bi bi-arrow-clockwise"></i></button>
        </div>
      </div>

      @if (d.reporte.estado_clave === 'solucionado') {
        <div class="alert alert-success d-flex gap-2 align-items-center">
          <i class="bi bi-check-circle-fill fs-4"></i>
          <div>
            <strong>Reporte solucionado</strong> · {{ fecha(d.reporte.fecha_solucion) }}
            @if (d.seguimientos.length) {
              <div class="small">Última acción: {{ d.seguimientos[d.seguimientos.length - 1].accion }}</div>
            }
          </div>
        </div>
      }

      <div class="row g-4">
        <!-- Columna principal -->
        <div class="col-xl-8">
          <div class="card mb-4">
            <div class="card-header"><i class="bi bi-info-circle me-1"></i> Datos del reporte</div>
            <div class="card-body">
              <p class="texto-pre">{{ d.reporte.descripcion }}</p>
              <dl class="row mb-0 small">
                <dt class="col-sm-4 col-lg-3">Ubicación</dt>
                <dd class="col-sm-8 col-lg-9">{{ d.reporte.edificio }} · {{ d.reporte.area }}</dd>
                <dt class="col-sm-4 col-lg-3">Categoría</dt>
                <dd class="col-sm-8 col-lg-9">{{ d.reporte.categoria }}</dd>
                <dt class="col-sm-4 col-lg-3">Reportó</dt>
                <dd class="col-sm-8 col-lg-9">{{ d.reporte.reportante }} ({{ tipo(d.reporte.reportante_tipo) }})</dd>
                <dt class="col-sm-4 col-lg-3">Responsable</dt>
                <dd class="col-sm-8 col-lg-9">{{ d.reporte.tecnico ?? 'Sin asignar' }}</dd>
                <dt class="col-sm-4 col-lg-3">Registrado</dt>
                <dd class="col-sm-8 col-lg-9">{{ fecha(d.reporte.created_at) }}</dd>
                <dt class="col-sm-4 col-lg-3">Última actualización</dt>
                <dd class="col-sm-8 col-lg-9 mb-0">{{ fecha(d.reporte.updated_at) }}</dd>
              </dl>
            </div>
          </div>

          <div class="card mb-4">
            <div class="card-header"><i class="bi bi-images me-1"></i> Evidencias ({{ d.evidencias.length }})</div>
            <div class="card-body">
              <app-lista-evidencias [evidencias]="d.evidencias" [mostrarVacio]="true" />
            </div>
          </div>

          <div class="card mb-4">
            <div class="card-header"><i class="bi bi-wrench-adjustable me-1"></i> Acciones realizadas ({{ d.seguimientos.length }})</div>
            <div class="card-body">
              @for (s of d.seguimientos; track s.id) {
                <div class="border-start border-3 border-primary ps-3 mb-3">
                  <div class="texto-pre">{{ s.accion }}</div>
                  <div class="small text-body-secondary">
                    {{ fecha(s.created_at) }} · {{ s.usuario }} ({{ s.rol }})
                    @if (s.minutos) { · {{ s.minutos }} min }
                  </div>
                  @if (s.evidencias.length) {
                    <div class="mt-2"><app-lista-evidencias [evidencias]="s.evidencias" /></div>
                  }
                </div>
              } @empty {
                <p class="text-body-secondary small mb-0">Todavía no hay acciones registradas.</p>
              }
            </div>
          </div>

          <div class="card">
            <div class="card-header"><i class="bi bi-chat-left-text me-1"></i> Comentarios ({{ d.comentarios.length }})</div>
            <div class="card-body">
              @for (c of d.comentarios; track c.id) {
                <div class="d-flex gap-2 mb-3">
                  <div class="rounded-circle bg-{{ c.perfil === 'reportante' ? 'secondary' : 'primary' }}-subtle d-grid flex-shrink-0" style="width:36px;height:36px;place-items:center">
                    <i class="bi bi-person"></i>
                  </div>
                  <div class="bg-body-tertiary rounded-3 p-2 px-3 flex-grow-1 min-w-0">
                    <div class="small"><strong>{{ c.usuario }}</strong> <span class="text-body-secondary">· {{ c.rol }} · {{ fecha(c.created_at) }}</span></div>
                    <div class="texto-pre">{{ c.comentario }}</div>
                    @if (c.evidencias.length) {
                      <div class="mt-2"><app-lista-evidencias [evidencias]="c.evidencias" /></div>
                    }
                  </div>
                </div>
              } @empty {
                <p class="text-body-secondary small">Sin comentarios.</p>
              }

              @if (d.acciones.comentar) {
                <form class="border-top pt-3 no-imprimir" (ngSubmit)="comentar()">
                  <label for="comentario" class="form-label">Agregar comentario o evidencia</label>
                  <textarea id="comentario" name="comentario" class="form-control mb-2" rows="3" maxlength="2000"
                    [(ngModel)]="textoComentario" placeholder="Escriba información adicional..."></textarea>
                  <app-selector-archivos #selComentario [(archivos)]="archivosComentario" />
                  <div class="text-end mt-2">
                    <button class="btn btn-primary" type="submit" [disabled]="enviando()"><i class="bi bi-send"></i> Publicar</button>
                  </div>
                </form>
              }
            </div>
          </div>
        </div>

        <!-- Columna lateral -->
        <div class="col-xl-4">
          @if (d.acciones.asignar) {
            <div class="card mb-4 border-primary-subtle no-imprimir">
              <div class="card-header"><i class="bi bi-person-check me-1"></i> {{ d.reporte.tecnico ? 'Reasignar' : 'Asignar' }} responsable</div>
              <form class="card-body" (ngSubmit)="asignar()">
                <label for="tecnico" class="form-label small">Personal de atención</label>
                <select id="tecnico" name="tecnico" class="form-select mb-2" [(ngModel)]="tecnicoId" required>
                  <option [ngValue]="null">Seleccione...</option>
                  @for (r of responsables(); track r.id) {
                    <option [ngValue]="r.id" [disabled]="r.id === d.reporte.tecnico_id">{{ r.nombre }} ({{ r.abiertos }} abiertos)</option>
                  }
                </select>
                <input class="form-control mb-2" name="notas" [(ngModel)]="notasAsignacion" maxlength="255" placeholder="Indicaciones (opcional)" />
                <button class="btn btn-primary w-100" type="submit" [disabled]="!tecnicoId || enviando()"><i class="bi bi-person-check"></i> Asignar</button>
              </form>
            </div>
          }

          @if (d.acciones.seguimiento) {
            <div class="card mb-4 border-success-subtle no-imprimir">
              <div class="card-header"><i class="bi bi-journal-plus me-1"></i> Registrar acción realizada</div>
              <form class="card-body" (ngSubmit)="registrarSeguimiento()">
                <label for="accion" class="form-label small requerido">Acción</label>
                <textarea id="accion" name="accion" class="form-control mb-2" rows="3" maxlength="3000" [(ngModel)]="accion"
                  placeholder="Ejemplo: Se reemplazó la fuente de poder."></textarea>
                <div class="row g-2 mb-2">
                  <div class="col-5">
                    <label for="minutos" class="form-label small">Minutos</label>
                    <input id="minutos" name="minutos" type="number" min="0" max="10000" class="form-control" [(ngModel)]="minutos" />
                  </div>
                  <div class="col-7">
                    <label for="estadoSeg" class="form-label small">Nuevo estado</label>
                    <select id="estadoSeg" name="estadoSeg" class="form-select" [(ngModel)]="estadoSeguimiento">
                      <option [ngValue]="null">Sin cambio</option>
                      @for (e of d.acciones.estados_permitidos; track e.id) {
                        <option [ngValue]="e.id">{{ e.nombre }}</option>
                      }
                    </select>
                  </div>
                </div>
                <app-selector-archivos #selSeguimiento [(archivos)]="archivosSeguimiento" />
                <button class="btn btn-success w-100 mt-2" type="submit" [disabled]="enviando()"><i class="bi bi-check2-square"></i> Guardar seguimiento</button>
              </form>
            </div>
          }

          @if (d.acciones.cambiar_estado && d.acciones.estados_permitidos.length) {
            <div class="card mb-4 no-imprimir">
              <div class="card-header"><i class="bi bi-arrow-repeat me-1"></i> Cambiar estado</div>
              <form class="card-body" (ngSubmit)="cambiarEstado()">
                <select class="form-select mb-2" name="estado" [(ngModel)]="estadoNuevo" aria-label="Nuevo estado">
                  <option [ngValue]="null">Seleccione el nuevo estado...</option>
                  @for (e of d.acciones.estados_permitidos; track e.id) {
                    <option [ngValue]="e.id">{{ e.nombre }}</option>
                  }
                </select>
                <input class="form-control mb-2" name="comentarioEstado" [(ngModel)]="comentarioEstado" maxlength="255" placeholder="Motivo del cambio (opcional)" />
                <button class="btn btn-outline-primary w-100" type="submit" [disabled]="!estadoNuevo || enviando()">Actualizar estado</button>
              </form>
            </div>
          }

          @if (d.acciones.cambiar_prioridad) {
            <div class="card mb-4 no-imprimir">
              <div class="card-header"><i class="bi bi-flag me-1"></i> Prioridad</div>
              <form class="card-body d-flex gap-2" (ngSubmit)="cambiarPrioridad()">
                <select class="form-select" name="prioridad" [(ngModel)]="prioridadNueva" aria-label="Prioridad">
                  @for (p of catalogos()?.prioridades ?? []; track p.id) {
                    <option [ngValue]="p.id">{{ p.nombre }}</option>
                  }
                </select>
                <button class="btn btn-outline-primary" type="submit" [disabled]="prioridadNueva === d.reporte.prioridad_id || enviando()">Cambiar</button>
              </form>
            </div>
          }

          <div class="card mb-4">
            <div class="card-header"><i class="bi bi-clock-history me-1"></i> Historial de estados</div>
            <div class="card-body">
              <app-linea-tiempo [historial]="d.historial" />
            </div>
          </div>

          @if (d.asignaciones.length) {
            <div class="card">
              <div class="card-header"><i class="bi bi-people me-1"></i> Asignaciones</div>
              <ul class="list-group list-group-flush small">
                @for (a of d.asignaciones; track a.id) {
                  <li class="list-group-item">
                    <div class="d-flex justify-content-between">
                      <strong>{{ a.tecnico }}</strong>
                      @if (a.activa) { <span class="badge text-bg-success">Vigente</span> }
                    </div>
                    <div class="text-body-secondary">{{ fecha(a.created_at) }} · por {{ a.asignado_por }}</div>
                    @if (a.notas) { <div>{{ a.notas }}</div> }
                  </li>
                }
              </ul>
            </div>
          }
        </div>
      </div>
    } @else if (errorCarga()) {
      <div class="alert alert-danger d-flex justify-content-between align-items-center">
        <span><i class="bi bi-shield-exclamation me-1"></i> {{ errorCarga() }}</span>
        <a [routerLink]="auth.rutaInicio()" class="btn btn-sm btn-outline-danger">Ir al inicio</a>
      </div>
    } @else {
      <div class="text-center py-5"><div class="spinner-border text-primary"></div></div>
    }
  `,
})
export class DetalleReporteComponent implements OnInit {
  /** Parámetro :id de la ruta (withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly auth = inject(AuthService);
  private readonly servicio = inject(ReportesService);
  private readonly notificacion = inject(NotificacionService);
  private readonly location = inject(Location);
  private readonly selComentario = viewChild<SelectorArchivos>('selComentario');
  private readonly selSeguimiento = viewChild<SelectorArchivos>('selSeguimiento');

  readonly detalle = signal<DetalleReporte | null>(null);
  readonly errorCarga = signal('');
  readonly responsables = signal<Responsable[]>([]);
  readonly catalogos = signal<Catalogos | null>(null);
  readonly enviando = signal(false);

  textoComentario = '';
  readonly archivosComentario = signal<File[]>([]);
  tecnicoId: number | null = null;
  notasAsignacion = '';
  accion = '';
  minutos: number | null = null;
  estadoSeguimiento: number | null = null;
  readonly archivosSeguimiento = signal<File[]>([]);
  estadoNuevo: number | null = null;
  comentarioEstado = '';
  prioridadNueva: number | null = null;

  protected readonly fecha = fmtFechaHora;

  async ngOnInit(): Promise<void> {
    await this.cargar();
    const d = this.detalle();
    if (d?.acciones.asignar) {
      this.servicio.responsables().then((r) => this.responsables.set(r)).catch(() => undefined);
    }
    if (d?.acciones.cambiar_prioridad) {
      this.servicio.obtenerCatalogos().then((c) => this.catalogos.set(c)).catch(() => undefined);
    }
  }

  async cargar(): Promise<void> {
    try {
      const d = await this.servicio.detalle(Number(this.id()));
      this.detalle.set(d);
      this.prioridadNueva = d.reporte.prioridad_id;
      this.errorCarga.set('');
    } catch (e) {
      this.errorCarga.set(e instanceof Error ? e.message : 'No se pudo cargar el reporte.');
    }
  }

  tipo(clave: string): string {
    return TIPOS_USUARIO[clave] ?? clave;
  }

  volver(): void {
    this.location.back();
  }

  imprimir(): void {
    window.print();
  }

  async comentar(): Promise<void> {
    if (!this.textoComentario.trim() && !this.archivosComentario().length) {
      this.notificacion.info('Escriba un comentario o adjunte una evidencia.');
      return;
    }
    const datos = new FormData();
    datos.append('comentario', this.textoComentario.trim());
    this.archivosComentario().forEach((a) => datos.append('evidencias[]', a, a.name));
    await this.ejecutar(() => this.servicio.comentar(this.reporteId(), datos), () => {
      this.textoComentario = '';
      this.selComentario()?.limpiar();
    });
  }

  async asignar(): Promise<void> {
    if (!this.tecnicoId) return;
    const nombre = this.responsables().find((r) => r.id === this.tecnicoId)?.nombre ?? '';
    if (!(await this.notificacion.confirmar('Asignar responsable', `¿Asignar el reporte a ${nombre}?`, 'Asignar'))) return;
    await this.ejecutar(() => this.servicio.asignar(this.reporteId(), this.tecnicoId!, this.notasAsignacion), () => {
      this.tecnicoId = null;
      this.notasAsignacion = '';
    });
  }

  async registrarSeguimiento(): Promise<void> {
    if (this.accion.trim().length < 5) {
      this.notificacion.info('Describa la acción realizada (al menos 5 caracteres).');
      return;
    }
    const estado = this.detalle()?.acciones.estados_permitidos.find((e) => e.id === this.estadoSeguimiento);
    if (estado?.es_final && !(await this.notificacion.confirmar(`Marcar como «${estado.nombre}»`, 'El reporte quedará cerrado. ¿Continuar?', 'Sí, guardar'))) {
      return;
    }
    const datos = new FormData();
    datos.append('accion', this.accion.trim());
    if (this.minutos !== null && this.minutos !== undefined) datos.append('minutos', String(this.minutos));
    if (this.estadoSeguimiento) datos.append('estado_id', String(this.estadoSeguimiento));
    this.archivosSeguimiento().forEach((a) => datos.append('evidencias[]', a, a.name));
    await this.ejecutar(() => this.servicio.seguimiento(this.reporteId(), datos), () => {
      this.accion = '';
      this.minutos = null;
      this.estadoSeguimiento = null;
      this.selSeguimiento()?.limpiar();
    });
  }

  async cambiarEstado(): Promise<void> {
    if (!this.estadoNuevo) return;
    const estado = this.detalle()?.acciones.estados_permitidos.find((e) => e.id === this.estadoNuevo);
    if (!(await this.notificacion.confirmar('Cambiar estado', `El reporte pasará a «${estado?.nombre}». ¿Continuar?`, 'Cambiar'))) return;
    await this.ejecutar(() => this.servicio.cambiarEstado(this.reporteId(), this.estadoNuevo!, this.comentarioEstado), () => {
      this.estadoNuevo = null;
      this.comentarioEstado = '';
    });
  }

  async cambiarPrioridad(): Promise<void> {
    if (!this.prioridadNueva) return;
    await this.ejecutar(() => this.servicio.cambiarPrioridad(this.reporteId(), this.prioridadNueva!));
  }

  private reporteId(): number {
    return Number(this.id());
  }

  /** Ejecuta una acción, muestra el mensaje de la API y recarga el detalle. */
  private async ejecutar(accion: () => Promise<{ mensaje?: string }>, alTerminar?: () => void): Promise<void> {
    this.enviando.set(true);
    try {
      const r = await accion();
      alTerminar?.();
      this.notificacion.exito(r.mensaje ?? 'Operación realizada.');
      await this.cargar();
    } catch (e) {
      this.notificacion.error(e);
    } finally {
      this.enviando.set(false);
    }
  }
}
