import { Component, input } from '@angular/core';

/** Insignia de color para estados y prioridades. */
@Component({
  selector: 'app-etiqueta',
  template: `<span class="badge text-bg-{{ color() || 'secondary' }}" [class.fs-6]="grande()">{{ texto() }}</span>`,
})
export class Etiqueta {
  readonly texto = input.required<string>();
  readonly color = input<string>('secondary');
  readonly grande = input(false);
}
