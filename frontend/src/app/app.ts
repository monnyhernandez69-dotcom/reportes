import { Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ApiService } from './core/api.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    @if (cargando()) {
      <div class="barra-carga" role="progressbar" aria-label="Cargando"></div>
    }
    <router-outlet />
  `,
})
export class App {
  private readonly api = inject(ApiService);
  protected readonly cargando = computed(() => this.api.pendientes() > 0);
}
