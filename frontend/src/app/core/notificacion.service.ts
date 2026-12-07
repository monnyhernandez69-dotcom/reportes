import { Injectable } from '@angular/core';
import Swal from 'sweetalert2';
import { ErrorApi } from './api.service';

const colores = {
  confirmButtonColor: '#1f4e8c',
  cancelButtonColor: '#6c757d',
};

/** Mensajes y confirmaciones con SweetAlert2. */
@Injectable({ providedIn: 'root' })
export class NotificacionService {
  private readonly toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3200,
    timerProgressBar: true,
  });

  exito(mensaje: string, titulo?: string): void {
    void this.toast.fire({ icon: 'success', title: titulo ?? mensaje, text: titulo ? mensaje : undefined });
  }

  info(mensaje: string): void {
    void this.toast.fire({ icon: 'info', title: mensaje });
  }

  async alerta(titulo: string, html: string, icono: 'success' | 'info' | 'warning' = 'success'): Promise<void> {
    await Swal.fire({ icon: icono, title: titulo, html, confirmButtonText: 'Aceptar', ...colores });
  }

  /** Muestra el error de la API, con la lista de errores por campo si la hay. */
  error(e: unknown, titulo = 'No se pudo completar la operación'): void {
    const mensaje = e instanceof Error ? e.message : 'Ocurrió un error inesperado.';
    const errores = e instanceof ErrorApi ? Object.values(e.errores) : [];
    const html = errores.length
      ? `<p>${this.escapar(mensaje)}</p><ul class="text-start small mb-0">${errores.map((x) => `<li>${this.escapar(x)}</li>`).join('')}</ul>`
      : this.escapar(mensaje);
    void Swal.fire({ icon: 'error', title: titulo, html, confirmButtonText: 'Entendido', ...colores });
  }

  async confirmar(titulo: string, texto: string, boton = 'Sí, continuar', peligro = false): Promise<boolean> {
    const r = await Swal.fire({
      icon: peligro ? 'warning' : 'question',
      title: titulo,
      text: texto,
      showCancelButton: true,
      confirmButtonText: boton,
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
      focusCancel: peligro,
      ...colores,
      confirmButtonColor: peligro ? '#c0392b' : colores.confirmButtonColor,
    });
    return r.isConfirmed;
  }

  private escapar(texto: string): string {
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
  }
}
