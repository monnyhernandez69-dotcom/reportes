import { Component, input } from '@angular/core';

/** Tarjeta de indicador numérico (dashboard e inicio). */
@Component({
  selector: 'app-tarjeta-dato',
  template: `
    <div class="card h-100 tarjeta-dato">
      <div class="card-body d-flex align-items-center gap-3">
        <div class="icono bg-{{ color() }}-subtle text-{{ color() }}-emphasis">
          <i class="bi bi-{{ icono() }}"></i>
        </div>
        <div class="min-w-0">
          <div class="text-body-secondary small lh-sm">{{ titulo() }}</div>
          <div class="fs-3 fw-semibold lh-sm">{{ valor() }}</div>
          @if (detalle()) {
            <div class="small text-body-secondary">{{ detalle() }}</div>
          }
        </div>
      </div>
    </div>
  `,
})
export class TarjetaDato {
  readonly titulo = input.required<string>();
  readonly valor = input.required<string | number>();
  readonly icono = input('bar-chart');
  readonly color = input('primary');
  readonly detalle = input('');
}
