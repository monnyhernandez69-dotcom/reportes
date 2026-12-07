import { Component, ElementRef, OnDestroy, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Modal } from 'bootstrap';
import { AdminService, TipoCatalogo } from '../../core/admin.service';
import { ErrorApi } from '../../core/api.service';
import { NotificacionService } from '../../core/notificacion.service';
import { ReportesService } from '../../core/reportes.service';
import { Encabezado } from '../../shared/encabezado';

type TipoCampo = 'texto' | 'numero' | 'color' | 'casilla' | 'edificio';

interface Campo {
  nombre: string;
  etiqueta: string;
  tipo: TipoCampo;
  requerido?: boolean;
  enTabla?: boolean;
  ayuda?: string;
}

interface DefCatalogo {
  tipo: TipoCatalogo;
  titulo: string;
  singular: string;
  icono: string;
  campos: Campo[];
}

type Fila = Record<string, unknown> & { id: number; vinculados: number; activo: number; es_sistema?: number };

const COLORES = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'dark'];

const DEFINICIONES: DefCatalogo[] = [
  {
    tipo: 'edificios', titulo: 'Edificios', singular: 'edificio', icono: 'building',
    campos: [
      { nombre: 'clave', etiqueta: 'Clave', tipo: 'texto', requerido: true, enTabla: true },
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true, enTabla: true },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto', enTabla: true },
    ],
  },
  {
    tipo: 'areas', titulo: 'Áreas', singular: 'área', icono: 'door-open',
    campos: [
      { nombre: 'edificio_id', etiqueta: 'Edificio', tipo: 'edificio', requerido: true, enTabla: true },
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true, enTabla: true },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto' },
    ],
  },
  {
    tipo: 'categorias', titulo: 'Categorías', singular: 'categoría', icono: 'tags',
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true, enTabla: true },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto', enTabla: true },
    ],
  },
  {
    tipo: 'prioridades', titulo: 'Prioridades', singular: 'prioridad', icono: 'flag',
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true, enTabla: true },
      { nombre: 'nivel', etiqueta: 'Nivel (1 = más baja)', tipo: 'numero', requerido: true, enTabla: true },
      { nombre: 'color', etiqueta: 'Color', tipo: 'color', requerido: true, enTabla: true },
    ],
  },
  {
    tipo: 'estados', titulo: 'Estados', singular: 'estado', icono: 'signpost-split',
    campos: [
      { nombre: 'clave', etiqueta: 'Clave', tipo: 'texto', requerido: true, enTabla: true },
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true, enTabla: true },
      { nombre: 'color', etiqueta: 'Color', tipo: 'color', requerido: true, enTabla: true },
      { nombre: 'orden', etiqueta: 'Orden', tipo: 'numero', requerido: true, enTabla: true },
      { nombre: 'es_final', etiqueta: 'Estado final (cierra el reporte)', tipo: 'casilla', enTabla: true },
      { nombre: 'uso_atencion', etiqueta: 'Lo puede asignar el personal de atención', tipo: 'casilla', enTabla: true },
    ],
  },
];

/** CRUD de catálogos. Los registros vinculados se desactivan en lugar de eliminarse. */
@Component({
  selector: 'app-catalogos',
  imports: [FormsModule, Encabezado],
  template: `
    <app-encabezado titulo="Catálogos" descripcion="Edificios, áreas, categorías, prioridades y estados. Un registro con reportes vinculados no se elimina: se desactiva." icono="collection">
      <button class="btn btn-primary" (click)="nuevo()"><i class="bi bi-plus-lg"></i> Agregar {{ def().singular }}</button>
    </app-encabezado>

    <ul class="nav nav-tabs mb-0" role="tablist">
      @for (d of definiciones; track d.tipo) {
        <li class="nav-item" role="presentation">
          <button class="nav-link" type="button" role="tab" [class.active]="d.tipo === tipo()" [attr.aria-selected]="d.tipo === tipo()" (click)="cambiar(d.tipo)">
            <i class="bi bi-{{ d.icono }} me-1"></i>{{ d.titulo }}
          </button>
        </li>
      }
    </ul>

    <div class="card border-top-0 rounded-top-0">
      @if (tipo() === 'areas') {
        <div class="card-body border-bottom py-2 d-flex align-items-center gap-2">
          <label class="small text-body-secondary" for="filtroEdificio">Edificio:</label>
          <select id="filtroEdificio" class="form-select form-select-sm w-auto" [(ngModel)]="filtroEdificio">
            <option [ngValue]="0">Todos</option>
            @for (e of edificios(); track e.id) {
              <option [ngValue]="e.id">{{ e.nombre }}</option>
            }
          </select>
        </div>
      }
      <div class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead class="table-light">
            <tr>
              @for (c of columnas(); track c.nombre) {
                <th>{{ c.etiqueta }}</th>
              }
              <th class="text-center">Vinculados</th>
              <th class="text-center">Activo</th>
              <th class="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            @for (f of filasVisibles(); track f.id) {
              <tr [class.text-body-secondary]="!f.activo">
                @for (c of columnas(); track c.nombre) {
                  <td>
                    @switch (c.tipo) {
                      @case ('color') { <span class="badge text-bg-{{ f[c.nombre] }}">{{ f[c.nombre] }}</span> }
                      @case ('casilla') { <i class="bi" [class.bi-check-lg]="f[c.nombre]" [class.text-success]="f[c.nombre]" [class.bi-dash]="!f[c.nombre]"></i> }
                      @case ('edificio') { {{ f['edificio'] }} }
                      @default { {{ f[c.nombre] }} }
                    }
                  </td>
                }
                <td class="text-center"><span class="badge rounded-pill" [class.text-bg-light]="!f.vinculados" [class.text-bg-primary]="f.vinculados">{{ f.vinculados }}</span></td>
                <td class="text-center">
                  <div class="form-check form-switch d-inline-block">
                    <input class="form-check-input" type="checkbox" role="switch" [checked]="!!f.activo" (change)="alternarActivo(f)"
                      [disabled]="!!f.es_sistema" [attr.aria-label]="'Activo ' + f['nombre']" />
                  </div>
                </td>
                <td class="text-end text-nowrap">
                  <button class="btn btn-sm btn-outline-primary" (click)="editar(f)" title="Editar"><i class="bi bi-pencil"></i></button>
                  <button class="btn btn-sm btn-outline-danger ms-1" (click)="eliminar(f)" [title]="f.vinculados ? 'Tiene registros vinculados' : 'Eliminar'"><i class="bi bi-trash"></i></button>
                </td>
              </tr>
            } @empty {
              <tr><td [attr.colspan]="columnas().length + 3" class="text-center text-body-secondary py-4">Sin registros.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    <div class="modal fade" #modal tabindex="-1" aria-labelledby="tituloCatalogo" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <form class="modal-content" (ngSubmit)="guardar()">
          <div class="modal-header">
            <h2 class="modal-title h5" id="tituloCatalogo">{{ editandoId() ? 'Editar' : 'Agregar' }} {{ def().singular }}</h2>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button>
          </div>
          <div class="modal-body">
            @for (c of def().campos; track c.nombre) {
              <div class="mb-3">
                @switch (c.tipo) {
                  @case ('casilla') {
                    <div class="form-check">
                      <input class="form-check-input" type="checkbox" [id]="'c-' + c.nombre" [name]="c.nombre" [(ngModel)]="valores[c.nombre]" />
                      <label class="form-check-label" [for]="'c-' + c.nombre">{{ c.etiqueta }}</label>
                    </div>
                  }
                  @case ('color') {
                    <label class="form-label" [class.requerido]="c.requerido" [for]="'c-' + c.nombre">{{ c.etiqueta }}</label>
                    <select class="form-select" [id]="'c-' + c.nombre" [name]="c.nombre" [(ngModel)]="valores[c.nombre]" [class.is-invalid]="errores()[c.nombre]">
                      @for (col of colores; track col) {
                        <option [value]="col">{{ col }}</option>
                      }
                    </select>
                    <span class="badge text-bg-{{ valores[c.nombre] }} mt-2">Vista previa</span>
                  }
                  @case ('edificio') {
                    <label class="form-label requerido" [for]="'c-' + c.nombre">{{ c.etiqueta }}</label>
                    <select class="form-select" [id]="'c-' + c.nombre" [name]="c.nombre" [(ngModel)]="valores[c.nombre]" [class.is-invalid]="errores()[c.nombre]">
                      <option [ngValue]="''">Seleccione...</option>
                      @for (e of edificios(); track e.id) {
                        <option [ngValue]="e.id">{{ e.nombre }}</option>
                      }
                    </select>
                  }
                  @default {
                    <label class="form-label" [class.requerido]="c.requerido" [for]="'c-' + c.nombre">{{ c.etiqueta }}</label>
                    <input class="form-control" [id]="'c-' + c.nombre" [name]="c.nombre" [type]="c.tipo === 'numero' ? 'number' : 'text'"
                      [(ngModel)]="valores[c.nombre]" [disabled]="bloqueado(c.nombre)" [class.is-invalid]="errores()[c.nombre]" />
                  }
                }
                @if (errores()[c.nombre]) {
                  <div class="invalid-feedback d-block">{{ errores()[c.nombre] }}</div>
                }
              </div>
            }
            <div class="form-check form-switch">
              <input class="form-check-input" type="checkbox" role="switch" id="c-activo" name="activo" [(ngModel)]="valores['activo']" [disabled]="bloqueado('activo')" />
              <label class="form-check-label" for="c-activo">Activo (disponible en formularios)</label>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
            <button type="submit" class="btn btn-primary" [disabled]="enviando()"><i class="bi bi-save"></i> Guardar</button>
          </div>
        </form>
      </div>
    </div>
  `,
})
export class Catalogos implements OnInit, OnDestroy {
  private readonly admin = inject(AdminService);
  private readonly reportes = inject(ReportesService);
  private readonly notificacion = inject(NotificacionService);
  private readonly modalRef = viewChild.required<ElementRef<HTMLElement>>('modal');
  private modal?: Modal;

  readonly definiciones = DEFINICIONES;
  readonly colores = COLORES;
  readonly tipo = signal<TipoCatalogo>('edificios');
  readonly filas = signal<Fila[]>([]);
  readonly edificios = signal<{ id: number; nombre: string }[]>([]);
  readonly editandoId = signal<number | null>(null);
  readonly enviando = signal(false);
  readonly errores = signal<Record<string, string>>({});
  private readonly sistema = signal(false);
  filtroEdificio = 0;
  valores: Record<string, unknown> = {};

  readonly def = computed(() => DEFINICIONES.find((d) => d.tipo === this.tipo())!);
  readonly columnas = computed(() => this.def().campos.filter((c) => c.enTabla));

  filasVisibles(): Fila[] {
    return this.tipo() === 'areas' && this.filtroEdificio
      ? this.filas().filter((f) => f['edificio_id'] === this.filtroEdificio)
      : this.filas();
  }

  async ngOnInit(): Promise<void> {
    await this.cargar();
  }

  ngOnDestroy(): void {
    this.modal?.dispose();
  }

  async cambiar(tipo: TipoCatalogo): Promise<void> {
    this.tipo.set(tipo);
    this.filas.set([]);
    await this.cargar();
  }

  async cargar(): Promise<void> {
    try {
      this.filas.set(await this.admin.catalogo<Fila>(this.tipo()));
      if (this.tipo() === 'areas' && !this.edificios().length) {
        this.edificios.set(await this.admin.catalogo<{ id: number; nombre: string }>('edificios'));
      }
    } catch (e) {
      this.notificacion.error(e);
    }
  }

  bloqueado(campo: string): boolean {
    // Estados del sistema: su clave y su estado activo no pueden cambiar.
    return this.sistema() && (campo === 'clave' || campo === 'activo');
  }

  nuevo(): void {
    this.editandoId.set(null);
    this.sistema.set(false);
    this.valores = { activo: true };
    for (const c of this.def().campos) {
      this.valores[c.nombre] = c.tipo === 'casilla' ? false : c.tipo === 'color' ? 'secondary' : c.tipo === 'edificio' ? this.filtroEdificio || '' : '';
    }
    this.abrir();
  }

  editar(f: Fila): void {
    this.editandoId.set(f.id);
    this.sistema.set(!!f.es_sistema);
    this.valores = { activo: !!f.activo };
    for (const c of this.def().campos) {
      this.valores[c.nombre] = c.tipo === 'casilla' ? !!f[c.nombre] : (f[c.nombre] ?? '');
    }
    this.abrir();
  }

  private abrir(): void {
    this.errores.set({});
    this.modal ??= new Modal(this.modalRef().nativeElement);
    this.modal.show();
  }

  async guardar(): Promise<void> {
    this.enviando.set(true);
    this.errores.set({});
    try {
      const r = await this.admin.guardarCatalogo(this.tipo(), this.editandoId(), this.valores);
      this.modal?.hide();
      this.notificacion.exito(r.mensaje ?? 'Guardado.');
      await this.cargar();
      this.reportes.obtenerCatalogos(true).catch(() => undefined);
    } catch (e) {
      if (e instanceof ErrorApi) this.errores.set(e.errores);
      this.notificacion.error(e);
    } finally {
      this.enviando.set(false);
    }
  }

  async alternarActivo(f: Fila): Promise<void> {
    const datos: Record<string, unknown> = { activo: !f.activo };
    for (const c of this.def().campos) datos[c.nombre] = f[c.nombre];
    try {
      await this.admin.guardarCatalogo(this.tipo(), f.id, datos);
      this.notificacion.exito(f.activo ? 'Registro desactivado.' : 'Registro activado.');
      await this.cargar();
    } catch (e) {
      this.notificacion.error(e);
      await this.cargar();
    }
  }

  async eliminar(f: Fila): Promise<void> {
    const nombre = String(f['nombre'] ?? '');
    if (f.vinculados) {
      const desactivar = await this.notificacion.confirmar(
        'No se puede eliminar',
        `«${nombre}» tiene ${f.vinculados} registro(s) vinculados. Para conservar el historial puede desactivarlo. ¿Desactivarlo ahora?`,
        'Desactivar',
      );
      if (desactivar && f.activo) await this.alternarActivo(f);
      return;
    }
    if (!(await this.notificacion.confirmar(`Eliminar ${this.def().singular}`, `¿Eliminar «${nombre}» de forma permanente?`, 'Eliminar', true))) return;
    try {
      const r = await this.admin.eliminarCatalogo(this.tipo(), f.id);
      this.notificacion.exito(r.mensaje ?? 'Registro eliminado.');
      await this.cargar();
      this.reportes.obtenerCatalogos(true).catch(() => undefined);
    } catch (e) {
      this.notificacion.error(e);
    }
  }
}
