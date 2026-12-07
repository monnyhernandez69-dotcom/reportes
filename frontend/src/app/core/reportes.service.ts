import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
import {
  Area, Catalogos, DetalleReporte, FiltrosReporte, Informe, Reporte, Responsable, ResumenEstados, SeguimientoPropio,
} from './modelos';

export type Ambito = 'propios' | 'asignados' | 'todos';

/** Operaciones de reportes contra la API (Fetch + JSON / FormData). */
@Injectable({ providedIn: 'root' })
export class ReportesService {
  private readonly api = inject(ApiService);
  private catalogos?: Promise<Catalogos>;

  /** Catálogos activos (se guardan en memoria durante la sesión). */
  obtenerCatalogos(recargar = false): Promise<Catalogos> {
    if (!this.catalogos || recargar) {
      this.catalogos = this.api.get<Catalogos>('catalogos').then((r) => r.data);
      this.catalogos.catch(() => (this.catalogos = undefined));
    }
    return this.catalogos;
  }

  async areas(edificioId: number | string): Promise<Area[]> {
    return (await this.api.get<Area[]>(`edificios/${edificioId}/areas`)).data;
  }

  async listar(ambito: Ambito, filtros: FiltrosReporte = {}): Promise<Reporte[]> {
    return (await this.api.get<Reporte[]>('reportes', { ambito, ...filtros })).data;
  }

  async resumen(ambito: Ambito): Promise<ResumenEstados> {
    return (await this.api.get<ResumenEstados>('reportes/resumen', { ambito })).data;
  }

  async detalle(id: number): Promise<DetalleReporte> {
    return (await this.api.get<DetalleReporte>(`reportes/${id}`)).data;
  }

  /** Alta con evidencias: multipart/form-data. */
  crear(datos: FormData) {
    return this.api.post<Reporte>('reportes', datos);
  }

  comentar(id: number, datos: FormData) {
    return this.api.post<null>(`reportes/${id}/comentarios`, datos);
  }

  seguimiento(id: number, datos: FormData) {
    return this.api.post<Reporte>(`reportes/${id}/seguimientos`, datos);
  }

  cambiarEstado(id: number, estado_id: number, comentario: string) {
    return this.api.post<Reporte>(`reportes/${id}/estado`, { estado_id, comentario });
  }

  cambiarPrioridad(id: number, prioridad_id: number) {
    return this.api.post<Reporte>(`reportes/${id}/prioridad`, { prioridad_id });
  }

  asignar(id: number, tecnico_id: number, notas: string) {
    return this.api.post<Reporte>(`reportes/${id}/asignar`, { tecnico_id, notas });
  }

  async responsables(): Promise<Responsable[]> {
    return (await this.api.get<Responsable[]>('responsables')).data;
  }

  async misSeguimientos(): Promise<SeguimientoPropio[]> {
    return (await this.api.get<SeguimientoPropio[]>('seguimientos/mios')).data;
  }

  async informe(filtros: FiltrosReporte): Promise<Informe> {
    return (await this.api.get<Informe>('informes', { ...filtros })).data;
  }
}
