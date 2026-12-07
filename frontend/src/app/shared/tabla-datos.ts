import { AfterViewInit, Component, ElementRef, OnDestroy, effect, input, output, untracked, viewChild } from '@angular/core';
import DataTable, { Api } from 'datatables.net-bs5';
import 'datatables.net-buttons-bs5';
import 'datatables.net-responsive-bs5';

/** Configuración de DataTables y de cada columna (derivadas de los tipos de la librería). */
type ConfigTabla = NonNullable<ConstructorParameters<typeof DataTable>[1]>;
type ColumnaBase = NonNullable<NonNullable<ConfigTabla['columns']>[number]>;
/** responsivePriority (extensión Responsive): 1 = la última columna en ocultarse. */
export type ColumnaTabla = ColumnaBase & { responsivePriority?: number };

export interface AccionTabla {
  accion: string;
  id: number;
}

const IDIOMA = {
  processing: 'Procesando...',
  search: 'Buscar:',
  lengthMenu: 'Mostrar _MENU_ registros',
  info: 'Mostrando _START_ a _END_ de _TOTAL_ registros',
  infoEmpty: 'Sin registros para mostrar',
  infoFiltered: '(filtrado de _MAX_ registros)',
  loadingRecords: 'Cargando...',
  zeroRecords: 'No se encontraron resultados',
  emptyTable: 'No hay datos disponibles',
  paginate: { first: 'Primero', previous: 'Anterior', next: 'Siguiente', last: 'Último' },
  aria: { orderable: 'Ordenar por esta columna', orderableReverse: 'Invertir el orden' },
  buttons: { copy: 'Copiar', print: 'Imprimir' },
};

let exportadoresListos: Promise<void> | null = null;

/**
 * JSZip (Excel) y pdfmake (PDF) se cargan bajo demanda para no aumentar
 * el tamaño inicial de la aplicación.
 */
function cargarExportadores(): Promise<void> {
  exportadoresListos ??= Promise.all([
    import('jszip'),
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/vfs_fonts'),
  ]).then(([jszip, pdfmakeModulo, vfsModulo]) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pdfMake: any = (pdfmakeModulo as any).default ?? pdfmakeModulo;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const vfs: any = (vfsModulo as any).default ?? vfsModulo;
    if (typeof pdfMake.addVirtualFileSystem === 'function') {
      pdfMake.addVirtualFileSystem(vfs);
    } else {
      pdfMake.vfs = vfs;
    }
    DataTable.Buttons.jszip(jszip.default ?? jszip);
    DataTable.Buttons.pdfMake(pdfMake);
  });
  return exportadoresListos;
}

/**
 * Envoltorio reutilizable de DataTables (Bootstrap 5, responsive y exportación).
 * Las acciones se declaran en el HTML de la columna con
 * <button data-accion="ver" data-id="5">, y se emiten en (accion).
 */
@Component({
  selector: 'app-tabla-datos',
  template: `<table #tabla class="table table-hover table-striped align-middle w-100"></table>`,
})
export class TablaDatos implements AfterViewInit, OnDestroy {
  readonly columnas = input.required<ColumnaTabla[]>();
  readonly datos = input<unknown[]>([]);
  readonly exportar = input(false);
  readonly tituloExportacion = input('Reporte');
  /** Texto bajo el título en Excel/PDF (por ejemplo, los filtros aplicados). */
  readonly mensajeExportacion = input('');
  readonly orden = input<[number, 'asc' | 'desc'][]>([]);
  readonly porPagina = input(10);
  readonly accion = output<AccionTabla>();

  private readonly tabla = viewChild.required<ElementRef<HTMLTableElement>>('tabla');
  private api?: Api;

  constructor() {
    effect(() => {
      const filas = this.datos();
      const api = untracked(() => this.api);
      if (api) {
        api.clear();
        api.rows.add(filas as object[]);
        api.draw(false);
      }
    });
  }

  async ngAfterViewInit(): Promise<void> {
    if (this.exportar()) {
      await cargarExportadores();
    }

    const nombreArchivo = () => `${this.tituloExportacion().replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}`;
    const exportOptions = { columns: ':not(.no-exportar)' };

    this.api = new DataTable(this.tabla().nativeElement, {
      data: this.datos() as object[],
      columns: this.columnas(),
      order: this.orden(),
      pageLength: this.porPagina(),
      lengthMenu: [10, 25, 50, 100],
      responsive: true,
      autoWidth: false,
      language: IDIOMA,
      layout: this.exportar()
        ? {
            topStart: {
              buttons: [
                {
                  extend: 'excelHtml5',
                  text: '<i class="bi bi-file-earmark-excel"></i> Excel',
                  className: 'btn btn-success btn-sm',
                  title: () => this.tituloExportacion(),
                  messageTop: () => this.mensajeExportacion(),
                  filename: nombreArchivo,
                  exportOptions,
                },
                {
                  extend: 'pdfHtml5',
                  text: '<i class="bi bi-file-earmark-pdf"></i> PDF',
                  className: 'btn btn-danger btn-sm',
                  title: () => this.tituloExportacion(),
                  messageTop: () => this.mensajeExportacion(),
                  filename: nombreArchivo,
                  orientation: 'landscape',
                  pageSize: 'LETTER',
                  exportOptions,
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  customize: (doc: any) => {
                    doc.defaultStyle.fontSize = 8;
                    doc.styles.tableHeader.fillColor = '#1f4e8c';
                    doc.footer = (pagina: number, total: number) => ({
                      text: `Sistema de Reportes Institucionales · Página ${pagina} de ${total}`,
                      alignment: 'center',
                      fontSize: 7,
                      margin: [0, 10, 0, 0],
                    });
                  },
                },
              ],
            },
            topEnd: 'search',
            bottomStart: ['pageLength', 'info'],
            bottomEnd: 'paging',
          }
        : undefined,
    });

    this.api.on('click', '[data-accion]', (e: Event) => {
      const boton = (e.target as HTMLElement).closest<HTMLElement>('[data-accion]');
      if (boton?.dataset['accion'] && boton.dataset['id']) {
        e.preventDefault();
        this.accion.emit({ accion: boton.dataset['accion'], id: Number(boton.dataset['id']) });
      }
    });
  }

  ngOnDestroy(): void {
    this.api?.destroy();
  }
}
