import { describe, it, expect } from '@jest/globals';
import {
  resolveCustomerPagination,
  DEFAULT_CUSTOMER_PAGE_SIZE,
  MAX_CUSTOMER_PAGE_SIZE,
} from '../src/modules/customer/application/customer-list-pagination';

describe('resolveCustomerPagination', () => {
  it('is not paginated unless paged=1 is sent (keeps array responses for other callers)', () => {
    expect(resolveCustomerPagination({ limit: '1000' }).paginated).toBe(false);
    expect(resolveCustomerPagination({}).paginated).toBe(false);
    expect(resolveCustomerPagination({ paged: '1' }).paginated).toBe(true);
    expect(resolveCustomerPagination({ paged: 'true' }).paginated).toBe(true);
  });

  it('converts page (1-based) into an offset using the requested limit', () => {
    expect(resolveCustomerPagination({ paged: '1', limit: '25', page: '1' })).toEqual({ paginated: true, limit: 25, offset: 0 });
    expect(resolveCustomerPagination({ paged: '1', limit: '25', page: '2' })).toEqual({ paginated: true, limit: 25, offset: 25 });
    expect(resolveCustomerPagination({ paged: '1', limit: '10', page: '3' }).offset).toBe(20);
  });

  it('uses the default page size when limit is missing or invalid', () => {
    expect(resolveCustomerPagination({ paged: '1' }).limit).toBe(DEFAULT_CUSTOMER_PAGE_SIZE);
    expect(resolveCustomerPagination({ paged: '1', limit: 'abc' }).limit).toBe(DEFAULT_CUSTOMER_PAGE_SIZE);
    expect(resolveCustomerPagination({ paged: '1', limit: '-5' }).limit).toBe(DEFAULT_CUSTOMER_PAGE_SIZE);
  });

  it('caps the page size', () => {
    expect(resolveCustomerPagination({ paged: '1', limit: '100000' }).limit).toBe(MAX_CUSTOMER_PAGE_SIZE);
  });

  it('never returns a negative offset or treats page 0 as before the first page', () => {
    expect(resolveCustomerPagination({ paged: '1', page: '0' }).offset).toBe(0);
    expect(resolveCustomerPagination({ paged: '1', offset: '-10' }).offset).toBe(0);
  });

  it('an explicit offset wins over page', () => {
    expect(resolveCustomerPagination({ paged: '1', limit: '25', page: '3', offset: '7' }).offset).toBe(7);
  });
});
