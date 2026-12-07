/** Tipos compartidos con la API de CodeIgniter (JSON). */

export interface RespuestaApi<T> {
  ok: boolean;
  data: T;
  mensaje?: string;
  errores?: Record<string, string>;
}

export type Perfil = 'reportante' | 'atencion' | 'admin';

export interface Usuario {
  id: number;
  nombre: string;
  apellidos: string;
  email: string;
  tipo: string;
  matricula: string | null;
  rol: string;
  rol_clave: string;
  perfil: Perfil;
  permisos: string[];
}

export interface Edificio { id: number; clave: string; nombre: string; }
export interface Area { id: number; nombre: string; }
export interface Categoria { id: number; nombre: string; descripcion?: string | null; }
export interface Prioridad { id: number; nombre: string; nivel: number; color: string; }
export interface Estado {
  id: number;
  clave: string;
  nombre: string;
  color: string;
  orden?: number;
  es_final: number;
  uso_atencion?: number;
}

export interface Catalogos {
  edificios: Edificio[];
  categorias: Categoria[];
  prioridades: Prioridad[];
  estados: Estado[];
}

export interface Reporte {
  id: number;
  folio: string;
  titulo: string;
  descripcion: string;
  created_at: string;
  updated_at: string;
  fecha_solucion: string | null;
  usuario_id: number;
  edificio_id: number;
  area_id: number;
  categoria_id: number;
  prioridad_id: number;
  estado_id: number;
  edificio: string;
  area: string;
  categoria: string;
  prioridad: string;
  prioridad_color: string;
  prioridad_nivel: number;
  estado: string;
  estado_clave: string;
  estado_color: string;
  estado_final: number;
  reportante: string;
  reportante_tipo: string;
  reportante_email: string;
  tecnico_id: number | null;
  tecnico: string | null;
  fecha_asignacion: string | null;
}

export interface Evidencia {
  id: number;
  nombre_original: string;
  mime: string;
  tamano: number;
  created_at: string;
  comentario_id: number | null;
  seguimiento_id: number | null;
  usuario: string;
}

export interface HistorialEstado {
  id: number;
  comentario: string | null;
  created_at: string;
  estado_anterior: string | null;
  color_anterior: string | null;
  estado_nuevo: string;
  color_nuevo: string;
  usuario: string;
  rol: string;
}

export interface Comentario {
  id: number;
  comentario: string;
  created_at: string;
  usuario_id: number;
  usuario: string;
  rol: string;
  perfil: Perfil;
  evidencias: Evidencia[];
}

export interface Seguimiento {
  id: number;
  accion: string;
  minutos: number | null;
  created_at: string;
  usuario: string;
  rol: string;
  evidencias: Evidencia[];
}

export interface Asignacion {
  id: number;
  activa: number;
  notas: string | null;
  created_at: string;
  tecnico: string;
  asignado_por: string;
}

export interface DetalleReporte {
  reporte: Reporte;
  historial: HistorialEstado[];
  comentarios: Comentario[];
  seguimientos: Seguimiento[];
  evidencias: Evidencia[];
  asignaciones: Asignacion[];
  acciones: {
    comentar: boolean;
    asignar: boolean;
    cambiar_estado: boolean;
    cambiar_prioridad: boolean;
    seguimiento: boolean;
    estados_permitidos: Estado[];
  };
}

export interface ResumenEstados {
  total: number;
  por_estado: (Estado & { total: number })[];
  recientes: Reporte[];
}

export interface FiltrosReporte {
  q?: string;
  estado_id?: string;
  prioridad_id?: string;
  categoria_id?: string;
  edificio_id?: string;
  area_id?: string;
  tecnico_id?: string;
  desde?: string;
  hasta?: string;
  /** '1' = solo reportes en estados no finales */
  abiertos?: string;
}

export interface Responsable { id: number; nombre: string; email: string; abiertos: number; }

export interface UsuarioAdmin {
  id: number;
  rol_id: number;
  nombre: string;
  apellidos: string;
  email: string;
  tipo: string;
  matricula: string | null;
  telefono: string | null;
  activo: number;
  ultimo_acceso: string | null;
  created_at: string;
  rol: string;
  perfil: Perfil;
  reportes?: number;
}

export interface Rol {
  id: number;
  clave: string;
  nombre: string;
  descripcion: string | null;
  perfil: Perfil;
  es_sistema: number;
  usuarios: number;
  permisos: number[];
}

export interface Permiso { id: number; clave: string; nombre: string; modulo: string; }

export interface Conteo { id?: number; nombre: string; total: number; color?: string; }

export interface Dashboard {
  totales: {
    total: number;
    abiertos: number;
    solucionados: number;
    pendientes: number;
    sin_asignar: number;
    ultimos_30: number;
    horas_promedio: number | null;
  };
  por_estado: Conteo[];
  por_prioridad: Conteo[];
  por_categoria: Conteo[];
  por_edificio: Conteo[];
  mensual: { mes: string; registrados: number; solucionados: number }[];
  por_tecnico: { nombre: string; abiertos: number; solucionados: number }[];
}

export interface Informe {
  filas: Reporte[];
  por_estado: Conteo[];
  por_categoria: Conteo[];
  generado: string;
}

export interface SeguimientoPropio {
  id: number;
  accion: string;
  minutos: number | null;
  created_at: string;
  reporte_id: number;
  folio: string;
  titulo: string;
  estado: string;
  estado_color: string;
  evidencias: number;
}
