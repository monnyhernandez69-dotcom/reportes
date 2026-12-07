import { badge, esc, fmtFechaHora } from '../core/formato';
import { Reporte } from '../core/modelos';
import { ColumnaTabla } from '../shared/tabla-datos';

/**
 * Columnas de DataTables para listados de reportes. Los valores se escapan
 * antes de insertarse como HTML.
 */
export function columnasReportes(opciones: { reportante?: boolean; responsable?: boolean; asignar?: boolean } = {}): ColumnaTabla[] {
  const columnas: ColumnaTabla[] = [
    { title: 'Folio', data: 'folio', responsivePriority: 2, className: 'font-monospace small text-nowrap', render: (v: string) => esc(v) },
    { title: 'Título', data: 'titulo', responsivePriority: 3, render: (v: string) => esc(v) },
    {
      title: 'Ubicación',
      data: 'edificio',
      render: (_: string, tipo: string, r: Reporte) =>
        tipo === 'display' ? `${esc(r.edificio)}<br><small class="text-body-secondary">${esc(r.area)}</small>` : `${r.edificio} - ${r.area}`,
    },
    { title: 'Categoría', data: 'categoria', render: (v: string) => esc(v) },
    {
      title: 'Prioridad',
      data: 'prioridad_nivel',
      render: (_: number, tipo: string, r: Reporte) => (tipo === 'display' ? badge(r.prioridad, r.prioridad_color) : tipo === 'sort' ? r.prioridad_nivel : r.prioridad),
    },
    {
      title: 'Estado',
      data: 'estado',
      responsivePriority: 4,
      render: (_: string, tipo: string, r: Reporte) => (tipo === 'display' ? badge(r.estado, r.estado_color) : r.estado),
    },
  ];

  if (opciones.reportante) {
    columnas.push({ title: 'Reportante', data: 'reportante', render: (v: string) => esc(v) });
  }
  if (opciones.responsable) {
    columnas.push({
      title: 'Responsable',
      data: 'tecnico',
      defaultContent: '',
      render: (v: string | null, tipo: string) =>
        v ? esc(v) : tipo === 'display' ? '<span class="text-body-secondary fst-italic">Sin asignar</span>' : 'Sin asignar',
    });
  }

  columnas.push(
    {
      title: 'Registrado',
      data: 'created_at',
      className: 'text-nowrap small',
      render: (v: string, tipo: string) => (tipo === 'display' || tipo === 'export' ? fmtFechaHora(v) : v),
    },
    {
      title: 'Acciones',
      data: 'id',
      responsivePriority: 1,
      orderable: false,
      searchable: false,
      className: 'no-exportar text-end text-nowrap',
      render: (id: number, _t: string, r: Reporte) =>
        `<button class="btn btn-sm btn-outline-primary" data-accion="ver" data-id="${id}" title="Ver detalle"><i class="bi bi-eye"></i></button>` +
        (opciones.asignar && !r.estado_final
          ? ` <button class="btn btn-sm btn-outline-success" data-accion="asignar" data-id="${id}" title="Asignar responsable"><i class="bi bi-person-check"></i></button>`
          : ''),
    },
  );

  return columnas;
}
