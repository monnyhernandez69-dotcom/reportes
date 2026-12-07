import { Component, input } from '@angular/core';

/** Encabezado de página con título, descripción y acciones proyectadas. */
@Component({
  selector: 'app-encabezado',
  template: `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
      <div class="min-w-0">
        <h1 class="h3 mb-1 d-flex align-items-center gap-2">
          @if (icono()) {
            <i class="bi bi-{{ icono() }} text-primary"></i>
          }
          {{ titulo() }}
        </h1>
        @if (descripcion()) {
          <p class="text-body-secondary mb-0">{{ descripcion() }}</p>
        }
      </div>
      <div class="d-flex flex-wrap gap-2 no-imprimir">
        <ng-content />
      </div>
    </div>
  `,
})
export class Encabezado {
  readonly titulo = input.required<string>();
  readonly descripcion = input<string>('');
  readonly icono = input<string>('');
}
