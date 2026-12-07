import { Component, OnDestroy, effect, inject, input, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { fmtTamano } from '../core/formato';
import { Evidencia } from '../core/modelos';
import { NotificacionService } from '../core/notificacion.service';

/**
 * Muestra evidencias protegidas. Las descarga con Fetch (cookie de sesión) y
 * las presenta como Blob, por lo que la API comprueba el acceso en cada archivo.
 */
@Component({
  selector: 'app-lista-evidencias',
  template: `
    @if (evidencias().length) {
      <div class="d-flex flex-wrap gap-2">
        @for (e of evidencias(); track e.id) {
          <div class="evidencia">
            @if (miniaturas()[e.id]; as url) {
              <img class="miniatura" [src]="url" [alt]="e.nombre_original" (click)="abrir(e)" />
            } @else {
              <button type="button" class="miniatura border-0" (click)="abrir(e)" [attr.aria-label]="'Abrir ' + e.nombre_original">
                <i class="bi" [class.bi-file-earmark-pdf]="e.mime === 'application/pdf'" [class.bi-image]="e.mime !== 'application/pdf'"></i>
              </button>
            }
            <div class="small text-truncate mt-1" [title]="e.nombre_original">{{ e.nombre_original }}</div>
            <div class="d-flex justify-content-between align-items-center">
              <span class="small text-body-secondary">{{ tamano(e.tamano) }}</span>
              <button type="button" class="btn btn-link btn-sm p-0" (click)="descargar(e)" title="Descargar" aria-label="Descargar">
                <i class="bi bi-download"></i>
              </button>
            </div>
          </div>
        }
      </div>
    } @else if (mostrarVacio()) {
      <p class="text-body-secondary small mb-0">Sin evidencias.</p>
    }
  `,
})
export class ListaEvidencias implements OnDestroy {
  private readonly api = inject(ApiService);
  private readonly notificacion = inject(NotificacionService);

  readonly evidencias = input<Evidencia[]>([]);
  readonly mostrarVacio = input(false);
  readonly miniaturas = signal<Record<number, string>>({});
  protected readonly tamano = fmtTamano;

  private readonly solicitadas = new Set<number>();

  constructor() {
    effect(() => {
      for (const e of this.evidencias()) {
        if (e.mime.startsWith('image/') && !this.solicitadas.has(e.id)) {
          this.solicitadas.add(e.id);
          this.api
            .blob(`evidencias/${e.id}`)
            .then((b) => this.miniaturas.update((m) => ({ ...m, [e.id]: URL.createObjectURL(b) })))
            .catch(() => undefined);
        }
      }
    });
  }

  async abrir(e: Evidencia): Promise<void> {
    try {
      const url = this.miniaturas()[e.id] ?? URL.createObjectURL(await this.api.blob(`evidencias/${e.id}`));
      window.open(url, '_blank', 'noopener');
    } catch (err) {
      this.notificacion.error(err, 'No se pudo abrir la evidencia');
    }
  }

  async descargar(e: Evidencia): Promise<void> {
    try {
      const url = URL.createObjectURL(await this.api.blob(`evidencias/${e.id}`));
      const a = document.createElement('a');
      a.href = url;
      a.download = e.nombre_original;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (err) {
      this.notificacion.error(err, 'No se pudo descargar la evidencia');
    }
  }

  ngOnDestroy(): void {
    Object.values(this.miniaturas()).forEach((u) => URL.revokeObjectURL(u));
  }
}
