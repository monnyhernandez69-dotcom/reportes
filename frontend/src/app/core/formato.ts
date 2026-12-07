/** Utilidades de formato en español (México). */

const fechaHora = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
const soloFecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' });

/** Convierte "AAAA-MM-DD HH:MM:SS" (hora local del servidor) en Date. */
export function aFecha(valor: string | null | undefined): Date | null {
  if (!valor) return null;
  // Sin zona horaria explícita, "AAAA-MM-DDTHH:MM:SS" se interpreta como hora local.
  const texto = valor.length === 10 ? `${valor}T00:00:00` : valor.replace(' ', 'T');
  const d = new Date(texto);
  return isNaN(d.getTime()) ? null : d;
}

export function fmtFechaHora(valor: string | null | undefined): string {
  const d = aFecha(valor);
  return d ? fechaHora.format(d) : '—';
}

export function fmtFecha(valor: string | null | undefined): string {
  const d = aFecha(valor);
  return d ? soloFecha.format(d) : '—';
}

export function fmtTamano(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Escapa texto para insertarlo en HTML generado (DataTables). */
export function esc(texto: unknown): string {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function badge(texto: string, color: string): string {
  // text-bg-* de Bootstrap 5.3 ajusta el color del texto para mantener el contraste.
  return `<span class="badge text-bg-${esc(color)}">${esc(texto)}</span>`;
}

export const TIPOS_USUARIO: Record<string, string> = {
  alumno: 'Alumno',
  docente: 'Docente',
  trabajador: 'Trabajador',
  personal: 'Personal',
};

/** Fecha local en formato AAAA-MM-DD (para inputs type=date). */
export function hoyISO(offsetDias = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDias);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
