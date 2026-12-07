import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-no-encontrado',
  imports: [RouterLink],
  template: `
    <div class="text-center py-5">
      <i class="bi bi-signpost-2 display-1 text-body-secondary"></i>
      <h1 class="h3 mt-3">Página no encontrada</h1>
      <p class="text-body-secondary">La dirección no existe o no tiene acceso a ella.</p>
      <a class="btn btn-primary" [routerLink]="auth.rutaInicio()">Ir al inicio</a>
    </div>
  `,
})
export class NoEncontrado {
  protected readonly auth = inject(AuthService);
}
