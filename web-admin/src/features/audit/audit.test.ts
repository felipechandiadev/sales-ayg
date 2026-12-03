import { describe, it, expect } from 'vitest';
import { auditActionLabel, AUDIT_ACTION_LABELS } from './types/audit.types';
import { summarizeDetails } from './utils/summarize-details';

describe('auditoría en pantalla', () => {
  it('muestra el nombre legible de la acción y, si no la conoce, el código', () => {
    expect(auditActionLabel('payment.create')).toBe('Cobro registrado');
    expect(auditActionLabel('algo.nuevo')).toBe('algo.nuevo');
  });

  it('todas las etiquetas usan el formato area.verbo', () => {
    for (const key of Object.keys(AUDIT_ACTION_LABELS)) expect(key).toMatch(/^[a-z_]+\.[a-z_]+$/);
  });

  it('resume el detalle en una línea', () => {
    expect(summarizeDetails(null)).toBe('');
    expect(summarizeDetails({ amount: 400, reference: 'REF-1' })).toBe('amount: 400 · reference: REF-1');
    expect(summarizeDetails({ ids: ['a', 'b'] })).toBe('ids: ["a","b"]');
  });
});
