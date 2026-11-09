import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ConvertSaleOrderToSaleDto } from '../src/modules/transaction/application/dto/convert-sale-order-to-sale.dto';

/** Validates only the invoiceFolio field of the conversion DTO (no database needed). */
async function folioErrors(invoiceFolio: unknown): Promise<string[]> {
  const dto = plainToInstance(ConvertSaleOrderToSaleDto, {
    saleOrderId: '00000000-0000-4000-8000-000000000000',
    paymentTerms: [],
    invoiceFolio,
  });
  const errors = await validate(dto);
  const folio = errors.find((e) => e.property === 'invoiceFolio');
  return folio ? Object.values(folio.constraints ?? {}) : [];
}

describe('Invoice folio validation (conversion DTO)', () => {
  it('is mandatory', async () => {
    expect((await folioErrors(undefined)).length).toBeGreaterThan(0);
    expect((await folioErrors('')).length).toBeGreaterThan(0);
  });

  it('accepts alphanumeric folios with dashes up to 20 characters', async () => {
    expect(await folioErrors('VTA-000123')).toEqual([]);
    expect(await folioErrors('vta-1')).toEqual([]);
    expect(await folioErrors('A'.repeat(20))).toEqual([]);
  });

  it('rejects spaces, symbols and folios longer than 20 characters', async () => {
    expect((await folioErrors('FAC 12')).length).toBeGreaterThan(0);
    expect((await folioErrors('FAC/12')).length).toBeGreaterThan(0);
    expect((await folioErrors('A'.repeat(21))).length).toBeGreaterThan(0);
  });
});
