import { describe, it, expect } from '@jest/globals';
import { resolveCustomerOrder, CUSTOMER_SORT_FIELDS } from '../src/modules/customer/application/customer-list-sort';

describe('resolveCustomerOrder', () => {
  it('defaults to newest first when no sort is requested', () => {
    expect(resolveCustomerOrder({})).toEqual({ expression: 'customer."createdAt"', direction: 'DESC' });
  });

  it('orders by a whitelisted field in the requested direction', () => {
    expect(resolveCustomerOrder({ sortField: 'currentBalance', sort: 'desc' })).toEqual({
      expression: 'customer."currentBalance"',
      direction: 'DESC',
    });
    expect(resolveCustomerOrder({ sortField: 'currentBalance', sort: 'asc' }).direction).toBe('ASC');
  });

  it('ignores any field outside the whitelist and never puts user text into SQL', () => {
    const hostile = resolveCustomerOrder({ sortField: 'id; DROP TABLE customers --', sort: 'asc' });
    expect(hostile).toEqual({ expression: 'customer."createdAt"', direction: 'DESC' });
    expect(hostile.expression).not.toContain('DROP');
  });

  it('maps every whitelisted field to its own fixed expression', () => {
    const expressions = CUSTOMER_SORT_FIELDS.map((field) => resolveCustomerOrder({ sortField: field }).expression);
    expect(new Set(expressions).size).toBe(CUSTOMER_SORT_FIELDS.length);
    for (const expr of expressions) expect(expr).toMatch(/customer|person/);
  });

  it('uses the business name or the first and last name for the name column', () => {
    expect(resolveCustomerOrder({ sortField: 'name' }).expression).toContain('businessName');
    expect(resolveCustomerOrder({ sortField: 'name' }).expression).toContain('firstName');
  });
});
