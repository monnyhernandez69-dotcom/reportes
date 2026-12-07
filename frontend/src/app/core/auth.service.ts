import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { Usuario } from './modelos';

/**
 * Sesión del usuario en el frontend. La API es la que valida permisos en cada
 * solicitud; aquí solo se usan para mostrar el menú y las acciones adecuadas.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);

  readonly usuario = signal<Usuario | null>(null);
  readonly autenticado = computed(() => this.usuario() !== null);
  private verificado = false;

  constructor() {
    this.api.alPerderSesion = () => this.usuario.set(null);
  }

  async login(email: string, password: string): Promise<Usuario> {
    const r = await this.api.post<Usuario>('auth/login', { email, password });
    this.usuario.set(r.data);
    this.verificado = true;
    return r.data;
  }

  async logout(): Promise<void> {
    try {
      await this.api.post('auth/logout');
    } finally {
      this.usuario.set(null);
    }
  }

  /** Recupera la sesión existente (cookie) una sola vez al abrir la aplicación. */
  async verificarSesion(): Promise<boolean> {
    if (this.verificado) {
      return this.autenticado();
    }
    try {
      const r = await this.api.get<Usuario>('auth/me');
      this.usuario.set(r.data);
    } catch {
      this.usuario.set(null);
    }
    this.verificado = true;
    return this.autenticado();
  }

  olvidarSesion(): void {
    this.usuario.set(null);
  }

  puede(...permisos: string[]): boolean {
    const u = this.usuario();
    return !!u && permisos.some((p) => u.permisos.includes(p));
  }

  /** Ruta de inicio según el perfil. */
  rutaInicio(): string {
    return this.puede('dashboard.ver') ? '/admin/dashboard' : '/inicio';
  }
}
