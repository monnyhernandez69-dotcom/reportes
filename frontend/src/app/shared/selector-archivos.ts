import { Component, input, model, signal } from '@angular/core';
import { fmtTamano } from '../core/formato';

const TIPOS = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const EXTENSIONES = ['jpg', 'jpeg', 'png', 'webp', 'pdf'];

/**
 * Selección de evidencias con validación previa en el navegador
 * (el servidor vuelve a validar tipo real y tamaño).
 */
@Component({
  selector: 'app-selector-archivos',
  template: `
    <div class="border border-2 border-dashed rounded-3 p-3 bg-body-tertiary" style="border-style: dashed !important">
      <div class="d-flex flex-wrap align-items-center gap-2">
        <button type="button" class="btn btn-outline-primary btn-sm" (click)="entrada.click()" [disabled]="archivos().length >= maximo()">
          <i class="bi bi-paperclip"></i> Adjuntar evidencia
        </button>
        <span class="small text-body-secondary">JPG, PNG, WEBP o PDF · máx. {{ maxMb() }} MB por archivo · hasta {{ maximo() }} archivos</span>
      </div>
      <input #entrada type="file" class="d-none" multiple accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf" (change)="agregar($event)" />

      @if (errores().length) {
        <div class="alert alert-warning py-2 px-3 small mt-2 mb-0">
          @for (e of errores(); track $index) {
            <div>{{ e }}</div>
          }
        </div>
      }

      @if (archivos().length) {
        <ul class="list-group list-group-flush mt-2">
          @for (a of archivos(); track $index) {
            <li class="list-group-item bg-transparent px-0 d-flex align-items-center gap-2">
              <i class="bi" [class.bi-file-earmark-pdf]="a.type === 'application/pdf'" [class.bi-file-earmark-image]="a.type !== 'application/pdf'"></i>
              <span class="text-truncate min-w-0 flex-grow-1">{{ a.name }}</span>
              <span class="small text-body-secondary">{{ tamano(a.size) }}</span>
              <button type="button" class="btn btn-sm btn-link text-danger p-0" (click)="quitar($index)" title="Quitar archivo" aria-label="Quitar archivo">
                <i class="bi bi-x-circle"></i>
              </button>
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class SelectorArchivos {
  readonly archivos = model<File[]>([]);
  readonly maximo = input(5);
  readonly maxMb = input(5);
  readonly errores = signal<string[]>([]);
  protected readonly tamano = fmtTamano;

  agregar(evento: Event): void {
    const elemento = evento.target as HTMLInputElement;
    const nuevos = Array.from(elemento.files ?? []);
    const errores: string[] = [];
    const aceptados: File[] = [];

    for (const archivo of nuevos) {
      const extension = archivo.name.split('.').pop()?.toLowerCase() ?? '';
      if (!TIPOS.includes(archivo.type) || !EXTENSIONES.includes(extension)) {
        errores.push(`${archivo.name}: tipo no permitido.`);
      } else if (archivo.size > this.maxMb() * 1024 * 1024) {
        errores.push(`${archivo.name}: supera ${this.maxMb()} MB.`);
      } else if (this.archivos().length + aceptados.length >= this.maximo()) {
        errores.push(`Solo se permiten ${this.maximo()} archivos.`);
        break;
      } else {
        aceptados.push(archivo);
      }
    }

    this.errores.set(errores);
    this.archivos.update((actuales) => [...actuales, ...aceptados]);
    elemento.value = '';
  }

  quitar(indice: number): void {
    this.archivos.update((actuales) => actuales.filter((_, i) => i !== indice));
  }

  limpiar(): void {
    this.archivos.set([]);
    this.errores.set([]);
  }
}
