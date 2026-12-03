import { describe, it, expect } from 'vitest';
import { normalizePaymentResponse, receiptFileName } from './payment-response';

describe('normalizePaymentResponse', () => {
  it('lee el cobro de data y conserva el saldo de un cobro parcial', () => {
    const r = normalizePaymentResponse({
      data: { id: 'p1', documentNumber: 'COB-000007', amount: 400, createdAt: '2026-12-03', remainingBalance: 600, newDebtCommitmentId: 'c2' },
      timestamp: 'x',
    });
    expect(r).toMatchObject({ id: 'p1', documentNumber: 'COB-000007', amount: 400, status: 'partial', remainingBalance: 600, newDebtCommitmentId: 'c2' });
  });

  it('un cobro completo no trae saldo y queda como éxito', () => {
    const r = normalizePaymentResponse({ data: { id: 'p2', amount: 1000 } });
    expect(r.status).toBe('success');
    expect(r.remainingBalance).toBeUndefined();
  });

  it('también acepta la forma plana y una respuesta vacía', () => {
    expect(normalizePaymentResponse({ id: 'p3', amount: 5 }).id).toBe('p3');
    expect(normalizePaymentResponse(null).id).toBe('');
  });
});

describe('receiptFileName', () => {
  it('arma un nombre seguro', () => {
    expect(receiptFileName('COB-000012')).toBe('recibo-COB-000012.pdf');
    expect(receiptFileName('../x y')).toBe('recibo-xy.pdf');
    expect(receiptFileName()).toBe('recibo-cobro.pdf');
  });
});
