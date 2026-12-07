import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';
import { RespuestaApi } from './modelos';

/** Error devuelto por la API con su código HTTP y errores por campo. */
export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    readonly estado: number,
    readonly errores: Record<string, string> = {},
  ) {
    super(mensaje);
  }
}

type Parametros = Record<string, string | number | boolean | null | undefined>;

/**
 * Cliente HTTP basado en Fetch API.
 *
 * - Envía y recibe JSON (o FormData para adjuntar archivos).
 * - Incluye la cookie de sesión (credentials: 'include').
 * - Agrega la cabecera X-Requested-With que exige la API para operaciones de escritura.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly router = inject(Router);

  /** Número de solicitudes en curso (para el indicador de carga global). */
  readonly pendientes = signal(0);

  /** Lo registra AuthService para limpiar la sesión local ante un 401. */
  alPerderSesion?: () => void;

  url(ruta: string, params?: Parametros): string {
    const base = environment.apiUrl.replace(/\/$/, '');
    const url = new URL(`${base}/${ruta.replace(/^\//, '')}`, document.baseURI);
    for (const [clave, valor] of Object.entries(params ?? {})) {
      if (valor !== null && valor !== undefined && valor !== '') {
        url.searchParams.set(clave, String(valor));
      }
    }
    return url.toString();
  }

  get<T>(ruta: string, params?: Parametros): Promise<RespuestaApi<T>> {
    return this.solicitar<T>('GET', ruta, undefined, params);
  }

  post<T>(ruta: string, cuerpo?: unknown): Promise<RespuestaApi<T>> {
    return this.solicitar<T>('POST', ruta, cuerpo);
  }

  put<T>(ruta: string, cuerpo?: unknown): Promise<RespuestaApi<T>> {
    return this.solicitar<T>('PUT', ruta, cuerpo);
  }

  patch<T>(ruta: string, cuerpo?: unknown): Promise<RespuestaApi<T>> {
    return this.solicitar<T>('PATCH', ruta, cuerpo);
  }

  delete<T>(ruta: string): Promise<RespuestaApi<T>> {
    return this.solicitar<T>('DELETE', ruta);
  }

  /** Descarga un archivo protegido (evidencia) como Blob. */
  async blob(ruta: string): Promise<Blob> {
    const respuesta = await fetch(this.url(ruta), {
      credentials: 'include',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    });
    if (!respuesta.ok) {
      const json = await respuesta.json().catch(() => null);
      throw new ErrorApi(json?.mensaje ?? 'No se pudo descargar el archivo.', respuesta.status);
    }
    return respuesta.blob();
  }

  private async solicitar<T>(metodo: string, ruta: string, cuerpo?: unknown, params?: Parametros): Promise<RespuestaApi<T>> {
    const cabeceras: Record<string, string> = {
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    };
    let body: BodyInit | undefined;

    if (cuerpo instanceof FormData) {
      body = cuerpo; // El navegador define el boundary de multipart/form-data.
    } else if (cuerpo !== undefined) {
      cabeceras['Content-Type'] = 'application/json';
      body = JSON.stringify(cuerpo);
    }

    this.pendientes.update((n) => n + 1);
    let respuesta: Response;
    try {
      respuesta = await fetch(this.url(ruta, params), { method: metodo, headers: cabeceras, body, credentials: 'include' });
    } catch {
      throw new ErrorApi('No hay conexión con el servidor. Verifique que la API esté en ejecución.', 0);
    } finally {
      this.pendientes.update((n) => n - 1);
    }

    let json: RespuestaApi<T> | null = null;
    try {
      json = (await respuesta.json()) as RespuestaApi<T>;
    } catch {
      json = null;
    }

    if (!respuesta.ok || !json?.ok) {
      if (respuesta.status === 401 && !ruta.startsWith('auth/')) {
        // Sesión expirada o cuenta desactivada
        this.alPerderSesion?.();
        void this.router.navigate(['/login'], { queryParams: { expirada: 1 } });
      }
      throw new ErrorApi(json?.mensaje ?? `Error ${respuesta.status} en el servidor.`, respuesta.status, json?.errores ?? {});
    }

    return json;
  }
}
