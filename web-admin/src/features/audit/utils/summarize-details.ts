import type { AuditLogEntry } from '../types/audit.types';

/** Resumen de una línea del contexto guardado (importes, referencias). */
export function summarizeDetails(details: AuditLogEntry['details']): string {
  if (!details) return '';
  return Object.entries(details)
    .map(([key, value]) => `${key}: ${typeof value === 'object' ? JSON.stringify(value) : String(value)}`)
    .join(' · ');
}
