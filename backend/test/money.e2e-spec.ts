/// <reference types="jest" />
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { User, UserRole } from '../src/modules/user/domain/user.entity';
import { Customer } from '../src/modules/customer/domain/customer.entity';
import { Ledger } from '../src/modules/transaction/domain/ledger.entity';
import { DebtCommitment } from '../src/modules/transaction/domain/debt-commitment.entity';
import { Transaction } from '../src/modules/transaction/domain/transaction.entity';
import { DebtStatus } from '../src/shared/enums/transaction.enums';

/**
 * Accounting invariants for the money flows, against a real PostgreSQL database.
 * Skipped unless TEST_DB_HOST is set.
 */
const describeIfDb = process.env.TEST_DB_HOST ? describe : describe.skip;

const DUE = new Date(Date.now() + 30 * 86_400_000).toISOString();

describeIfDb('Money flows keep the books balanced', () => {
  let app: INestApplication;
  let ds: DataSource;
  let token: string;
  let customerId: string;

  /** Sum of debits and credits over the whole ledger. Must always be equal. */
  async function ledgerTotals(): Promise<{ debit: number; credit: number }> {
    const row = await ds
      .getRepository(Ledger)
      .createQueryBuilder('l')
      .select('COALESCE(SUM(l.debit), 0)', 'debit')
      .addSelect('COALESCE(SUM(l.credit), 0)', 'credit')
      .getRawOne();
    return { debit: Number(row.debit), credit: Number(row.credit) };
  }

  async function expectBalanced(): Promise<void> {
    const { debit, credit } = await ledgerTotals();
    // A non-empty ledger is required, so an empty table cannot pass by accident.
    expect(debit).toBeGreaterThan(0);
    expect(debit).toBe(credit);
  }

  function api() {
    return {
      post: (url: string) => request(app.getHttpServer()).post(url).set('Authorization', `Bearer ${token}`),
      get: (url: string) => request(app.getHttpServer()).get(url).set('Authorization', `Bearer ${token}`),
    };
  }

  async function createSale(amount: number, terms: Array<{ amount: number }>) {
    const res = await api()
      .post('/transactions/sale')
      .send({
        customerId,
        amount,
        paymentTerms: terms.map((t) => ({ dueDate: DUE, amount: t.amount, paymentMethod: 'CASH' })),
        metadata: { netAmount: Math.round(amount / 1.19), taxAmount: amount - Math.round(amount / 1.19) },
      })
      .expect(201);
    return res.body.data as { id: string };
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    ds = app.get(DataSource);
    if (!/test/i.test(ds.options.database as string)) {
      throw new Error(`Refusing to reset non-test database "${ds.options.database}"`);
    }
    await ds.dropDatabase();
    await ds.synchronize();

    const users = ds.getRepository(User);
    await users.save(users.create({ userName: 'money-admin', mail: 'money@test.local', pass: 'money-pass', rol: UserRole.ADMIN }));
    token = (
      await request(app.getHttpServer()).post('/auth/login').send({ userName: 'money-admin', pass: 'money-pass' }).expect(201)
    ).body.access_token;

    customerId = (
      await request(app.getHttpServer())
        .post('/customers')
        .set('Authorization', `Bearer ${token}`)
        .send({ firstName: 'Cliente', lastName: 'Dinero', creditLimit: 100000 })
        .expect(201)
    ).body.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('a sale with two payment terms creates balanced entries and commitments that add up', async () => {
    const sale = await createSale(119, [{ amount: 60 }, { amount: 59 }]);

    const commitments = await ds.getRepository(DebtCommitment).find({ where: { transactionId: sale.id } });
    expect(commitments).toHaveLength(2);
    expect(commitments.reduce((sum, c) => sum + Number(c.amount), 0)).toBe(119);
    expect(new Set(commitments.map((c) => c.documentNumber)).size).toBe(2);

    const entries = await ds.getRepository(Ledger).find({ where: { transactionId: sale.id } });
    const debit = entries.reduce((s, e) => s + Number(e.debit), 0);
    const credit = entries.reduce((s, e) => s + Number(e.credit), 0);
    expect(debit).toBe(credit);
    await expectBalanced();
  });

  it('a sale whose amount is not divisible by 1.19 still balances (integer VAT split)', async () => {
    await createSale(50, [{ amount: 50 }]);
    await expectBalanced();
  });

  it('a payment reduces the open debt and keeps the ledger balanced', async () => {
    const sale = await createSale(200, [{ amount: 200 }]);
    const commitment = await ds.getRepository(DebtCommitment).findOne({ where: { transactionId: sale.id } });
    expect(commitment).not.toBeNull();

    await api()
      .post('/transactions/payment')
      .send({ debtCommitmentId: commitment!.id, amount: 200, paymentMethod: 'CASH' })
      .expect(201);

    const after = await ds.getRepository(DebtCommitment).findOne({ where: { id: commitment!.id } });
    expect(after?.status).toBe(DebtStatus.PAID);
    await expectBalanced();
  });

  it('a partial payment leaves the remainder as an open commitment', async () => {
    const sale = await createSale(300, [{ amount: 300 }]);
    const commitment = await ds.getRepository(DebtCommitment).findOne({ where: { transactionId: sale.id } });

    await api()
      .post('/transactions/payment')
      .send({ debtCommitmentId: commitment!.id, amount: 100, paymentMethod: 'CASH' })
      .expect(201);

    const open = await ds
      .getRepository(DebtCommitment)
      .find({ where: { transactionId: sale.id } });
    const outstanding = open.filter((c) => c.status !== DebtStatus.PAID && c.status !== DebtStatus.VOIDED);
    expect(outstanding.reduce((s, c) => s + Number(c.amount), 0)).toBe(200);
    await expectBalanced();
  });

  it('voiding a sale marks it voided and its open commitments voided, with the ledger still balanced', async () => {
    const sale = await createSale(238, [{ amount: 238 }]);
    await api().post('/transactions/void').send({ transactionId: sale.id, reason: 'prueba' }).expect(201);

    const voided = await ds.getRepository(Transaction).findOne({ where: { id: sale.id } });
    expect(voided?.isVoided).toBe(true);

    const commitments = await ds.getRepository(DebtCommitment).find({ where: { transactionId: sale.id } });
    expect(commitments.every((c) => c.status === DebtStatus.VOIDED || c.status === DebtStatus.PAID)).toBe(true);
    await expectBalanced();
  });

  it('a credit note against a sale keeps the ledger balanced', async () => {
    const sale = await createSale(119, [{ amount: 119 }]);
    await api()
      .post('/transactions/credit-note')
      .send({ originalTransactionId: sale.id, amount: 50, reason: 'devolución' })
      .expect(201);
    await expectBalanced();
  });

  it('a second sale cannot reuse an invoice folio already used by a sale', async () => {
    const folio = `FOLIO-${Date.now()}`;
    const convert = async () => {
      const order = await api()
        .post('/transactions/sale-order')
        .send({ customerId, amount: 119, metadata: { netAmount: 100, taxAmount: 19 } })
        .expect(201);
      const orderId = order.body.data.id;
      return api()
        .post(`/transactions/sale-orders/${orderId}/convert-to-sale`)
        .send({
          saleOrderId: orderId,
          invoiceFolio: folio,
          paymentTerms: [{ dueDate: DUE, amount: 119 }],
        });
    };
    await convert().then((r) => expect(r.status).toBe(201));
    const second = await convert();
    expect(second.status).toBe(409);
    expect(second.body.message).toContain(folio);
  });

  it('the transaction list is paginated and capped', async () => {
    const page = (await api().get('/transactions?limit=2&offset=0').expect(200)).body;
    expect(page.data.length).toBe(2);
    expect(page.limit).toBe(2);
    expect(page.total).toBeGreaterThan(2);

    const capped = (await api().get('/transactions?limit=100000').expect(200)).body;
    expect(capped.limit).toBe(500);
  });

  it('the customer balance is never negative after the operations above', async () => {
    const customer = await ds.getRepository(Customer).findOne({ where: { id: customerId } });
    expect(Number(customer?.currentBalance ?? 0)).toBeGreaterThanOrEqual(0);
  });

  describe('concurrent operations on the same customer', () => {
    let raceCustomerId: string;

    async function balanceOf(id: string): Promise<number> {
      const customer = await ds.getRepository(Customer).findOne({ where: { id } });
      return Number(customer?.currentBalance ?? 0);
    }

    function saleFor(id: string, amount: number) {
      return api()
        .post('/transactions/sale')
        .send({
          customerId: id,
          amount,
          paymentTerms: [{ dueDate: DUE, amount, paymentMethod: 'CASH' }],
          metadata: { netAmount: Math.round(amount / 1.19), taxAmount: amount - Math.round(amount / 1.19) },
        });
    }

    beforeAll(async () => {
      raceCustomerId = (
        await api().post('/customers').send({ firstName: 'Cliente', lastName: 'Concurrente' }).expect(201)
      ).body.id;
    });

    it('simultaneous sales never lose a balance update', async () => {
      const before = await balanceOf(raceCustomerId);
      const responses = await Promise.all(Array.from({ length: 12 }, () => saleFor(raceCustomerId, 100)));
      expect(responses.map((r) => r.status)).toEqual(Array(12).fill(201));
      expect(await balanceOf(raceCustomerId)).toBe(before + 12 * 100);
      await expectBalanced();
    });

    it('simultaneous payments of one commitment pay it only once', async () => {
      const sale = (await saleFor(raceCustomerId, 500).expect(201)).body.data as { id: string };
      const commitment = await ds.getRepository(DebtCommitment).findOneOrFail({ where: { transactionId: sale.id } });
      const before = await balanceOf(raceCustomerId);

      const responses = await Promise.all(
        Array.from({ length: 6 }, () =>
          api()
            .post('/transactions/payment')
            .send({ debtCommitmentId: commitment.id, amount: 500, paymentMethod: 'CASH' }),
        ),
      );

      expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
      expect(responses.filter((r) => r.status === 400)).toHaveLength(5);
      expect(await balanceOf(raceCustomerId)).toBe(before - 500);
      await expectBalanced();
    });

    it('simultaneous voids of one sale reverse it only once', async () => {
      const sale = (await saleFor(raceCustomerId, 300).expect(201)).body.data as { id: string };
      const before = await balanceOf(raceCustomerId);

      const responses = await Promise.all(
        Array.from({ length: 5 }, () => api().post('/transactions/void').send({ transactionId: sale.id, reason: 'race' })),
      );

      expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
      expect(await balanceOf(raceCustomerId)).toBe(before - 300);
      await expectBalanced();
    });
  });
});
