import { AfterViewInit, Component, ElementRef, OnDestroy, effect, input, untracked, viewChild } from '@angular/core';
import { Chart, ChartConfiguration, ChartType, registerables } from 'chart.js';

Chart.register(...registerables);
Chart.defaults.font.family = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
Chart.defaults.plugins.legend.labels.usePointStyle = true;

/** Colores de Bootstrap usados por los catálogos (estado/prioridad). */
export const COLORES_BS: Record<string, string> = {
  primary: '#1f4e8c',
  secondary: '#8a939b',
  success: '#1e8449',
  info: '#2e86c1',
  warning: '#d68910',
  danger: '#c0392b',
  dark: '#343a40',
};

/** Paleta para series sin color propio. */
export const PALETA = ['#1f4e8c', '#2e86c1', '#1e8449', '#d68910', '#c0392b', '#7d3c98', '#17a589', '#839192'];

export interface SerieGrafica {
  etiqueta: string;
  datos: number[];
  colores?: string | string[];
}

/** Envoltorio reutilizable de Chart.js. */
@Component({
  selector: 'app-grafica',
  template: `<div class="position-relative" [style.height.px]="alto()"><canvas #lienzo role="img" [attr.aria-label]="descripcion()"></canvas></div>`,
})
export class Grafica implements AfterViewInit, OnDestroy {
  readonly tipo = input<ChartType>('bar');
  readonly etiquetas = input<string[]>([]);
  readonly series = input<SerieGrafica[]>([]);
  readonly alto = input(260);
  readonly horizontal = input(false);
  readonly leyenda = input(true);
  readonly descripcion = input('Gráfica');

  private readonly lienzo = viewChild.required<ElementRef<HTMLCanvasElement>>('lienzo');
  private grafica?: Chart;

  constructor() {
    effect(() => {
      const config = this.configuracion();
      const g = untracked(() => this.grafica);
      if (g) {
        g.data = config.data;
        g.update();
      }
    });
  }

  ngAfterViewInit(): void {
    this.grafica = new Chart(this.lienzo().nativeElement, this.configuracion());
  }

  ngOnDestroy(): void {
    this.grafica?.destroy();
  }

  private configuracion(): ChartConfiguration {
    const circular = this.tipo() === 'doughnut' || this.tipo() === 'pie';
    return {
      type: this.tipo(),
      data: {
        labels: this.etiquetas(),
        datasets: this.series().map((s, i) => ({
          label: s.etiqueta,
          data: s.datos,
          backgroundColor: s.colores ?? (circular ? PALETA : PALETA[i % PALETA.length]),
          borderColor: circular ? '#fff' : (s.colores ?? PALETA[i % PALETA.length]),
          borderWidth: circular ? 2 : 1,
          borderRadius: circular ? 0 : 4,
          tension: 0.3,
          maxBarThickness: 42,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: this.horizontal() ? 'y' : 'x',
        plugins: {
          legend: { display: this.leyenda(), position: circular ? 'right' : 'top' },
        },
        scales: circular
          ? {}
          : {
              x: { grid: { display: !this.horizontal() ? false : true }, ticks: { precision: 0 } },
              y: { beginAtZero: true, ticks: { precision: 0 }, grid: { display: this.horizontal() ? false : true } },
            },
      },
    } as ChartConfiguration;
  }
}
