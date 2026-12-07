import { Component, input } from '@angular/core';
import { fmtFechaHora } from '../core/formato';
import { HistorialEstado } from '../core/modelos';
import { Etiqueta } from './etiqueta';

/** Historial de estados del reporte. */
@Component({
  selector: 'app-linea-tiempo',
  imports: [Etiqueta],
  template: `
    <ol class="linea-tiempo">
      @for (h of historial(); track h.id) {
        <li>
          <span class="punto bg-{{ h.color_nuevo }}"></span>
          <div class="d-flex flex-wrap align-items-center gap-1">
            @if (h.estado_anterior) {
              <app-etiqueta [texto]="h.estado_anterior" [color]="h.color_anterior ?? 'secondary'" />
              <i class="bi bi-arrow-right small text-body-secondary"></i>
            }
            <app-etiqueta [texto]="h.estado_nuevo" [color]="h.color_nuevo" />
          </div>
          @if (h.comentario) {
            <div class="mt-1">{{ h.comentario }}</div>
          }
          <div class="small text-body-secondary">{{ fecha(h.created_at) }} · {{ h.usuario }} ({{ h.rol }})</div>
        </li>
      }
    </ol>
  `,
})
export class LineaTiempo {
  readonly historial = input<HistorialEstado[]>([]);
  protected readonly fecha = fmtFechaHora;
}
