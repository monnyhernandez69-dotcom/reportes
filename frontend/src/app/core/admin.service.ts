import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
import { Dashboard, Permiso, Rol, UsuarioAdmin } from './modelos';

export type TipoCatalogo = 'edificios' | 'areas' | 'categorias' | 'prioridades' | 'estados';

/** Operaciones administrativas: usuarios, roles, catálogos y dashboard. */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly api = inject(ApiService);

  async dashboard(): Promise<Dashboard> {
    return (await this.api.get<Dashboard>('dashboard')).data;
  }

  // ---------------- Usuarios ----------------
  async usuarios(): Promise<UsuarioAdmin[]> {
    return (await this.api.get<UsuarioAdmin[]>('usuarios')).data;
  }

  guardarUsuario(id: number | null, datos: Record<string, unknown>) {
    return id ? this.api.put<UsuarioAdmin>(`usuarios/${id}`, datos) : this.api.post<UsuarioAdmin>('usuarios', datos);
  }

  cambiarEstadoUsuario(id: number, activo: boolean) {
    return this.api.patch<UsuarioAdmin>(`usuarios/${id}/estado`, { activo });
  }

  // ---------------- Roles ----------------
  async roles(): Promise<{ roles: Rol[]; permisos: Permiso[] }> {
    return (await this.api.get<{ roles: Rol[]; permisos: Permiso[] }>('roles')).data;
  }

  guardarRol(id: number | null, datos: Record<string, unknown>) {
    return id ? this.api.put<{ id: number }>(`roles/${id}`, datos) : this.api.post<{ id: number }>('roles', datos);
  }

  eliminarRol(id: number) {
    return this.api.delete<null>(`roles/${id}`);
  }

  // ---------------- Catálogos ----------------
  async catalogo<T = Record<string, unknown>>(tipo: TipoCatalogo): Promise<T[]> {
    return (await this.api.get<T[]>(`catalogos/${tipo}`)).data;
  }

  guardarCatalogo(tipo: TipoCatalogo, id: number | null, datos: Record<string, unknown>) {
    return id ? this.api.put(`catalogos/${tipo}/${id}`, datos) : this.api.post(`catalogos/${tipo}`, datos);
  }

  eliminarCatalogo(tipo: TipoCatalogo, id: number) {
    return this.api.delete<null>(`catalogos/${tipo}/${id}`);
  }
}
