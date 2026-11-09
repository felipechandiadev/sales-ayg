import { BadRequestException } from '@nestjs/common';
import { DateTime } from 'luxon';

/** Zona de negocio: los días se cortan en hora de Santiago, como en el resto del backend. */
export const REPORT_TIMEZONE = 'America/Santiago';
export const MAX_REPORT_DAYS = 366;

export interface ReportRange {
  start: DateTime;
  end: DateTime;
  /** Días del rango como YYYY-MM-DD, incluidos los que no tienen movimiento. */
  days: string[];
}

/**
 * Convierte from/to (YYYY-MM-DD, días calendario de Santiago) en un rango con límites exactos.
 * Rechaza formatos inválidos, rangos al revés y ventanas mayores a un año.
 */
export function parseReportRange(from: unknown, to: unknown): ReportRange {
  const start = parseDay(from, 'from').startOf('day');
  const end = parseDay(to, 'to').endOf('day');
  if (end < start) throw new BadRequestException('"to" debe ser igual o posterior a "from"');

  const days: string[] = [];
  for (let d = start.startOf('day'); d <= end; d = d.plus({ days: 1 })) {
    days.push(d.toISODate()!);
  }
  if (days.length > MAX_REPORT_DAYS) {
    throw new BadRequestException(`El rango no puede superar ${MAX_REPORT_DAYS} días`);
  }
  return { start, end, days };
}

function parseDay(value: unknown, field: string): DateTime {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new BadRequestException(`"${field}" debe tener formato YYYY-MM-DD`);
  }
  const parsed = DateTime.fromISO(value, { zone: REPORT_TIMEZONE });
  if (!parsed.isValid) throw new BadRequestException(`"${field}" no es una fecha válida`);
  return parsed;
}

/** Día calendario de Santiago (YYYY-MM-DD) de una fecha de base de datos. */
export function dayOf(date: Date): string {
  return DateTime.fromJSDate(date, { zone: REPORT_TIMEZONE }).toISODate()!;
}

/** Redondeo a pesos enteros (los montos del sistema son enteros). */
export const roundPesos = (n: number): number => Math.round(n);
