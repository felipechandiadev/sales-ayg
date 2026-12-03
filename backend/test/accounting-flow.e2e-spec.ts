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
import { AccountCodes } from '../src/shared/constants/account-codes';
import { DebtStatus, TransactionStatus } from '../src/shared/enums/transaction.enums';

/**
 * Flujo completo venta → cobro → anulación / nota de crédito contra PostgreSQL real,
 * comprobando cuenta por cuenta (no solo que el libro cuadre) y contra el saldo del cliente.
 *
 * Invariantes que se verifican en cada caso:
 *  - el libro mayor del cliente en Cuentas por Cobrar (+ Cheques por Cobrar) es igual a su saldo;
 *  - ese saldo es igual a la suma de sus compromisos abiertos;
 *  - el libro completo cuadra (debe = haber).
 * Solo corre si TEST_DB_HOST está definido y la base contiene "test" en el nombre.
 */
const describeIfDb = process.env.TEST_DB_HOST ? describe : describe.skip;

const DUE = new Date(Date.now() + 30 * 86_400_000).toISOString();
const AR = [AccountCodes.ACCOUNTS_RECEIVABLE, AccountCodes.CHECKS_RECEIVABLE];

describeIfDb('Flujo contable venta → cobro → anulación / nota de crédito', () => {
  let app: INestApplication;
  let ds: DataSource;
  let token: string;
  let seq = 0;

  const api = () => ({
    post: (url: string) => request(app.getHttpServer()).post(url).set('Authorization', `Bearer ${token}`),
    get: (url: string) => request(app.getHttpServer()).get(url).set('Authorization', `Bearer ${token}`),
  });

  async function newCustomer(): Promise<string> {
    const res = await api()
      .post('/customers')
      .send({ firstName: 'Cliente', lastName: `Flujo ${++seq}`, creditLimit: 10_000_000 })
      .expect(201);
    return res.body.id;
  }

  const split = (amount: number) => {
    const net = Math.round(amount / 1.19);
    return { net, tax: amount - net };
  };

  async function sale(customerId: string, amount: number, terms: number[] = [amount], method = 'CASH') {
    const { net, tax } = split(amount);
    const res = await api()
      .post('/transactions/sale')
      .send({
        customerId,
        amount,
        paymentTerms: terms.map((t) => ({ dueDate: DUE, amount: t, paymentMethod: method })),
        metadata: { netAmount: net, taxAmount: tax },
      })
      .expect(201);
    return res.body.data as { id: string };
  }

  const commitmentsOf = (saleId: string) =>
    ds.getRepository(DebtCommitment).find({ where: { transactionId: saleId }, order: { createdAt: 'ASC' } });

  /** Cobro con la espera necesaria: el asiento del cobro lo escribe un listener asíncrono. */
  async function pay(commitmentId: string, amount: number, method = 'CASH') {
    const res = await api().post('/transactions/payment').send({ debtCommitmentId: commitmentId, amount, paymentMethod: method });
    if (res.status === 201) await waitForLedger(res.body.data.id);
    return res;
  }

  async function waitForLedger(transactionId: string): Promise<void> {
    for (let i = 0; i < 50; i++) {
      if ((await ds.getRepository(Ledger).count({ where: { transactionId } })) > 0) return;
      await new Promise((r) => setTimeout(r, 40));
    }
    throw new Error(`No se escribieron asientos para la transacción ${transactionId}`);
  }

  const balanceOf = async (id: string) =>
    Number((await ds.getRepository(Customer).findOneOrFail({ where: { id } })).currentBalance);

  /** Débito − crédito de una cuenta, opcionalmente solo para un cliente. */
  async function net(accountCodes: string[], customerId?: string): Promise<number> {
    const qb = ds
      .getRepository(Ledger)
      .createQueryBuilder('l')
      .select('COALESCE(SUM(l.debit - l.credit), 0)', 'v')
      .where('l.accountCode IN (:...codes)', { codes: accountCodes });
    if (customerId) qb.andWhere('l.customerId = :customerId', { customerId });
    return Number((await qb.getRawOne()).v);
  }

  async function openCommitments(customerId: string): Promise<number> {
    const row = await ds
      .getRepository(DebtCommitment)
      .createQueryBuilder('c')
      .innerJoin(Transaction, 't', 't.id = c.transactionId')
      .select('COALESCE(SUM(c.amount), 0)', 'v')
      .where('t.customerId = :customerId', { customerId })
      .andWhere('c.status NOT IN (:...closed)', { closed: [DebtStatus.PAID, DebtStatus.VOIDED] })
      .getRawOne();
    return Number(row.v);
  }

  async function expectConsistent(customerId: string): Promise<void> {
    const balance = await balanceOf(customerId);
    expect({ ledgerAR: await net(AR, customerId) }).toEqual({ ledgerAR: balance });
    expect({ openCommitments: await openCommitments(customerId) }).toEqual({ openCommitments: balance });
    const totals = await ds
      .getRepository(Ledger)
      .createQueryBuilder('l')
      .select('COALESCE(SUM(l.debit), 0)', 'd')
      .addSelect('COALESCE(SUM(l.credit), 0)', 'c')
      .getRawOne();
    expect(Number(totals.d)).toBe(Number(totals.c));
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
    await users.save(users.create({ userName: 'flow-admin', mail: 'flow@test.local', pass: 'flow-pass', rol: UserRole.ADMIN }));
    token = (await request(app.getHttpServer()).post('/auth/login').send({ userName: 'flow-admin', pass: 'flow-pass' }).expect(201)).body
      .access_token;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('venta', () => {
    it('postea Cuentas por Cobrar, Ventas e IVA por el monto exacto y sube el saldo del cliente', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 11_900);

      const { net: n, tax } = split(11_900);
      const entries = await ds.getRepository(Ledger).find({ where: { transactionId: s.id } });
      const by = (code: string) => entries.filter((e) => e.accountCode === code);
      expect(by(AccountCodes.ACCOUNTS_RECEIVABLE).map((e) => [Number(e.debit), Number(e.credit)])).toEqual([[11_900, 0]]);
      expect(by(AccountCodes.SALES).map((e) => [Number(e.debit), Number(e.credit)])).toEqual([[0, n]]);
      expect(by(AccountCodes.VAT_PAYABLE).map((e) => [Number(e.debit), Number(e.credit)])).toEqual([[0, tax]]);

      expect(await balanceOf(customerId)).toBe(11_900);
      await expectConsistent(customerId);
    });

    it('una venta con cheque va a Cheques por Cobrar, no a Cuentas por Cobrar', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 5_000, [5_000], 'CHECK');
      const entries = await ds.getRepository(Ledger).find({ where: { transactionId: s.id } });
      expect(entries.some((e) => e.accountCode === AccountCodes.CHECKS_RECEIVABLE && Number(e.debit) === 5_000)).toBe(true);
      expect(entries.some((e) => e.accountCode === AccountCodes.ACCOUNTS_RECEIVABLE)).toBe(false);
      await expectConsistent(customerId);
    });

    it('rechaza términos de pago que no suman el monto, sin dejar rastro', async () => {
      const customerId = await newCustomer();
      const before = await ds.getRepository(Ledger).count();
      await api()
        .post('/transactions/sale')
        .send({ customerId, amount: 1_000, paymentTerms: [{ dueDate: DUE, amount: 900, paymentMethod: 'CASH' }] })
        .expect(400);
      expect(await ds.getRepository(Ledger).count()).toBe(before);
      expect(await balanceOf(customerId)).toBe(0);
    });
  });

  describe('conversión de nota de venta', () => {
    it('postea la venta una sola vez: una línea por cuenta, todas del cliente, y el libro coincide con el saldo', async () => {
      const customerId = await newCustomer();
      const order = await api()
        .post('/transactions/sale-order')
        .send({ customerId, amount: 11_900, metadata: { netAmount: 10_000, taxAmount: 1_900 } })
        .expect(201);
      const converted = await api()
        .post(`/transactions/sale-orders/${order.body.data.id}/convert-to-sale`)
        .send({ saleOrderId: order.body.data.id, invoiceFolio: `CONV-${++seq}`, paymentTerms: [{ dueDate: DUE, amount: 11_900 }] })
        .expect(201);

      // Los eventos se procesan de forma asíncrona: se espera un instante para que un posible
      // asiento duplicado (como ocurría antes) tenga tiempo de aparecer.
      await new Promise((r) => setTimeout(r, 300));

      const entries = await ds.getRepository(Ledger).find({ where: { transactionId: converted.body.data.id } });
      expect(entries.map((e) => [e.accountCode, Number(e.debit), Number(e.credit)]).sort()).toEqual(
        [
          [AccountCodes.ACCOUNTS_RECEIVABLE, 11_900, 0],
          [AccountCodes.SALES, 0, 10_000],
          [AccountCodes.VAT_PAYABLE, 0, 1_900],
        ].sort(),
      );
      expect(await ds.getRepository(Ledger).count({ where: { customerId } })).toBe(3);
      expect(entries.every((e) => !e.description?.includes('undefined'))).toBe(true);
      await expectConsistent(customerId);
    });
  });

  describe('cobros', () => {
    it('los asientos del cobro se escriben junto con el cobro, sin esperar a nadie', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 900);
      const [c] = await commitmentsOf(s.id);
      const res = await api().post('/transactions/payment').send({ debtCommitmentId: c.id, amount: 900, paymentMethod: 'CASH' }).expect(201);

      const entries = await ds.getRepository(Ledger).find({ where: { transactionId: res.body.data.id } });
      expect(entries.map((e) => [e.accountCode, Number(e.debit), Number(e.credit)]).sort()).toEqual(
        [
          [AccountCodes.BANK, 900, 0],
          [AccountCodes.ACCOUNTS_RECEIVABLE, 0, 900],
        ].sort(),
      );
    });

    it('un cobro completo deja la venta PAGADA, el saldo en 0 y el dinero en Banco', async () => {
      const customerId = await newCustomer();
      const bankBefore = await net([AccountCodes.BANK]);
      const s = await sale(customerId, 2_000);
      const [c] = await commitmentsOf(s.id);

      await pay(c.id, 2_000).then((r) => expect(r.status).toBe(201));

      expect(await balanceOf(customerId)).toBe(0);
      expect(await net([AccountCodes.BANK])).toBe(bankBefore + 2_000);
      const sold = await ds.getRepository(Transaction).findOneOrFail({ where: { id: s.id } });
      expect(sold.status).toBe(TransactionStatus.PAID);
      await expectConsistent(customerId);
    });

    it('cobros parciales sucesivos suman el total y recién el último deja la venta PAGADA', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000);

      let [open] = (await commitmentsOf(s.id)).filter((c) => c.status === DebtStatus.PENDING);
      await pay(open.id, 300).then((r) => expect(r.status).toBe(201));
      expect(await balanceOf(customerId)).toBe(700);
      expect((await ds.getRepository(Transaction).findOneOrFail({ where: { id: s.id } })).status).toBe(TransactionStatus.PENDING);
      await expectConsistent(customerId);

      [open] = (await commitmentsOf(s.id)).filter((c) => c.status === DebtStatus.PENDING);
      expect(Number(open.amount)).toBe(700);
      await pay(open.id, 700).then((r) => expect(r.status).toBe(201));

      expect(await balanceOf(customerId)).toBe(0);
      expect((await ds.getRepository(Transaction).findOneOrFail({ where: { id: s.id } })).status).toBe(TransactionStatus.PAID);
      await expectConsistent(customerId);
    });

    it('un cobro con cheque va a Cheques por Cobrar', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_500);
      const [c] = await commitmentsOf(s.id);
      const before = await net([AccountCodes.CHECKS_RECEIVABLE]);
      await pay(c.id, 1_500, 'CHECK').then((r) => expect(r.status).toBe(201));
      expect(await net([AccountCodes.CHECKS_RECEIVABLE])).toBe(before + 1_500);
      // La deuda con el cliente se cerró; lo que queda es un cheque en cartera.
      expect(await net([AccountCodes.ACCOUNTS_RECEIVABLE], customerId)).toBe(0);
      expect(await balanceOf(customerId)).toBe(0);
    });

    it('no se puede cobrar dos veces el mismo compromiso ni uno anulado', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 800);
      const [c] = await commitmentsOf(s.id);
      await pay(c.id, 800).then((r) => expect(r.status).toBe(201));
      await api().post('/transactions/payment').send({ debtCommitmentId: c.id, amount: 800, paymentMethod: 'CASH' }).expect(400);

      const s2 = await sale(customerId, 400);
      await api().post('/transactions/void').send({ transactionId: s2.id, reason: 'x' }).expect(201);
      const [c2] = await commitmentsOf(s2.id);
      await api().post('/transactions/payment').send({ debtCommitmentId: c2.id, amount: 400, paymentMethod: 'CASH' }).expect(400);
      await expectConsistent(customerId);
    });

    // Decisión: un cobro no puede superar el compromiso (sin tolerancia). El saldo del cliente no queda negativo.
    it('un cobro por sobre el compromiso se rechaza y no mueve nada', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000);
      const [c] = await commitmentsOf(s.id);
      const before = await balanceOf(customerId);
      await api().post('/transactions/payment').send({ debtCommitmentId: c.id, amount: 1_001, paymentMethod: 'CASH' }).expect(400);
      await api().post('/transactions/payment').send({ debtCommitmentId: c.id, amount: 1_100, paymentMethod: 'CASH' }).expect(400);
      expect(await balanceOf(customerId)).toBe(before);
      await expectConsistent(customerId);
      // El monto exacto sí se acepta.
      await api().post('/transactions/payment').send({ debtCommitmentId: c.id, amount: 1_000, paymentMethod: 'CASH' }).expect(201);
    });

    it('un cobro con monto cero o negativo se rechaza', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000);
      const [c] = await commitmentsOf(s.id);
      await api().post('/transactions/payment').send({ debtCommitmentId: c.id, amount: 0, paymentMethod: 'CASH' }).expect(400);
      await api().post('/transactions/payment').send({ debtCommitmentId: c.id, amount: -50, paymentMethod: 'CASH' }).expect(400);
      expect(await balanceOf(customerId)).toBe(1_000);
    });
  });

  describe('anulación', () => {
    it('anular una venta sin cobros deja todas las cuentas del cliente en cero', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 11_900);
      await api().post('/transactions/void').send({ transactionId: s.id, reason: 'error' }).expect(201);

      expect(await balanceOf(customerId)).toBe(0);
      expect(await net(AR, customerId)).toBe(0);
      const entries = await ds.getRepository(Ledger).find({ where: { customerId } });
      expect(entries.length).toBeGreaterThan(0);
      await expectConsistent(customerId);
    });

    it('anular una venta ya cobrada parcialmente deja el saldo y el libro del cliente coherentes', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000);
      const [c] = await commitmentsOf(s.id);
      await pay(c.id, 400).then((r) => expect(r.status).toBe(201));
      await api().post('/transactions/void').send({ transactionId: s.id, reason: 'devolución total' }).expect(201);

      // Lo cobrado (400) sigue siendo dinero recibido: el cliente queda con saldo a favor, no con deuda.
      // Lo esencial: el saldo coincide con el libro, y no hay deuda abierta de una venta anulada.
      expect(await openCommitments(customerId)).toBe(0);
      expect(await balanceOf(customerId)).toBe(await net(AR, customerId));
    });

    it('anular un cobro restituye la deuda y la deja cobrable de nuevo', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000);
      const [c] = await commitmentsOf(s.id);
      const payment = await pay(c.id, 1_000);
      expect(payment.status).toBe(201);
      expect(await balanceOf(customerId)).toBe(0);

      await api().post('/transactions/void').send({ transactionId: payment.body.data.id, reason: 'cheque rebotado' }).expect(201);

      expect(await balanceOf(customerId)).toBe(1_000);
      await expectConsistent(customerId);
    });

    it('anular un cobro parcial reabre el compromiso y retira el saldo creado', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000);
      const [c] = await commitmentsOf(s.id);
      const payment = await pay(c.id, 300);
      expect(await balanceOf(customerId)).toBe(700);

      await api().post('/transactions/void').send({ transactionId: payment.body.data.id, reason: 'error' }).expect(201);

      expect(await balanceOf(customerId)).toBe(1_000);
      await expectConsistent(customerId);
      const open = (await commitmentsOf(s.id)).filter((x) => x.status === DebtStatus.PENDING);
      expect(open.map((x) => Number(x.amount))).toEqual([1_000]);
    });

    it('no se puede anular un cobro si el saldo que dejó ya recibió otro cobro', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000);
      const [c] = await commitmentsOf(s.id);
      const first = await pay(c.id, 300);
      const remainder = (await commitmentsOf(s.id)).find((x) => x.status === DebtStatus.PENDING)!;
      await pay(remainder.id, 700).then((r) => expect(r.status).toBe(201));

      await api().post('/transactions/void').send({ transactionId: first.body.data.id, reason: 'x' }).expect(400);
      expect(await balanceOf(customerId)).toBe(0);
      await expectConsistent(customerId);
    });

    it('anular una nota de crédito devuelve la deuda y el libro vuelve a cuadrar', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000);
      const nc = await api().post('/transactions/credit-note').send({ originalTransactionId: s.id, amount: 400, reason: 'a' }).expect(201);
      expect(await balanceOf(customerId)).toBe(600);

      await api().post('/transactions/void').send({ transactionId: nc.body.data.id, reason: 'error' }).expect(201);

      expect(await balanceOf(customerId)).toBe(1_000);
      await expectConsistent(customerId);
      // Con la nota anulada, se puede volver a acreditar el total de la venta.
      await api().post('/transactions/credit-note').send({ originalTransactionId: s.id, amount: 1_000, reason: 'b' }).expect(201);
    });

    it('anular una nota de venta no toca el saldo del cliente', async () => {
      const customerId = await newCustomer();
      const order = await api()
        .post('/transactions/sale-order')
        .send({ customerId, amount: 119, metadata: { netAmount: 100, taxAmount: 19 } })
        .expect(201);
      await api().post('/transactions/void').send({ transactionId: order.body.data.id, reason: 'x' }).expect(201);
      expect(await balanceOf(customerId)).toBe(0);
    });

    it('no se pueden anular las anulaciones', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 500);
      const voided = await api().post('/transactions/void').send({ transactionId: s.id, reason: 'x' }).expect(201);
      await api().post('/transactions/void').send({ transactionId: voided.body.data.id, reason: 'y' }).expect(400);
    });

    it('no se puede anular una transacción dos veces ni una inexistente', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 500);
      await api().post('/transactions/void').send({ transactionId: s.id, reason: 'x' }).expect(201);
      await api().post('/transactions/void').send({ transactionId: s.id, reason: 'x' }).expect(400);
      await api().post('/transactions/void').send({ transactionId: '00000000-0000-4000-8000-000000000000', reason: 'x' }).expect(404);
    });
  });

  describe('nota de crédito', () => {
    it('baja las ventas, el IVA y la deuda por el monto exacto', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 11_900);
      const salesBefore = await net([AccountCodes.SALES]);
      const vatBefore = await net([AccountCodes.VAT_PAYABLE]);

      const res = await api().post('/transactions/credit-note').send({ originalTransactionId: s.id, amount: 5_950, reason: 'dev' }).expect(201);

      const { net: n, tax } = split(5_950);
      expect(await net([AccountCodes.SALES])).toBe(salesBefore + n);
      expect(await net([AccountCodes.VAT_PAYABLE])).toBe(vatBefore + tax);
      expect(await balanceOf(customerId)).toBe(11_900 - 5_950);
      expect(res.body.data.type).toBe('CREDIT_NOTE');
    });

    it('rebaja los compromisos abiertos empezando por el vencimiento más lejano', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000, [400, 600]);
      const before = await commitmentsOf(s.id);
      const far = [...before].sort((x, y) => String(y.dueDate).localeCompare(String(x.dueDate)))[0];

      await api().post('/transactions/credit-note').send({ originalTransactionId: s.id, amount: 700, reason: 'dev' }).expect(201);

      const after = await commitmentsOf(s.id);
      const open = after.filter((c) => c.status === DebtStatus.PENDING).reduce((t, c) => t + Number(c.amount), 0);
      expect(open).toBe(300);
      expect(after.find((c) => c.id === far.id)!.status).toBe(DebtStatus.VOIDED);
    });

    it('rechaza una nota que excede lo pendiente de cobro', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000);
      const [c] = await commitmentsOf(s.id);
      await pay(c.id, 600);
      await api().post('/transactions/credit-note').send({ originalTransactionId: s.id, amount: 500, reason: 'a' }).expect(400);
      await api().post('/transactions/credit-note').send({ originalTransactionId: s.id, amount: 400, reason: 'a' }).expect(201);
    });

    it('anular la nota restituye los compromisos', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000, [400, 600]);
      const nc = await api().post('/transactions/credit-note').send({ originalTransactionId: s.id, amount: 700, reason: 'a' }).expect(201);
      await api().post('/transactions/void').send({ transactionId: nc.body.data.id, reason: 'x' }).expect(201);
      const open = (await commitmentsOf(s.id)).filter((c) => c.status === DebtStatus.PENDING).reduce((t, c) => t + Number(c.amount), 0);
      expect(open).toBe(1_000);
    });

    it('las notas de crédito sumadas no pueden superar la venta', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000);
      await api().post('/transactions/credit-note').send({ originalTransactionId: s.id, amount: 700, reason: 'a' }).expect(201);
      await api().post('/transactions/credit-note').send({ originalTransactionId: s.id, amount: 700, reason: 'b' }).expect(400);
      expect(await balanceOf(customerId)).toBeGreaterThanOrEqual(0);
    });

    it('no se emite sobre una venta anulada ni sobre algo que no es una venta', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000);
      await api().post('/transactions/void').send({ transactionId: s.id, reason: 'x' }).expect(201);
      await api().post('/transactions/credit-note').send({ originalTransactionId: s.id, amount: 100, reason: 'a' }).expect(400);

      const s2 = await sale(customerId, 1_000);
      const [c] = await commitmentsOf(s2.id);
      const payment = await pay(c.id, 1_000);
      await api().post('/transactions/credit-note').send({ originalTransactionId: payment.body.data.id, amount: 100, reason: 'a' }).expect(400);
    });

    it('rechaza un monto cero o negativo', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000);
      await api().post('/transactions/credit-note').send({ originalTransactionId: s.id, amount: 0, reason: 'a' }).expect(400);
      await api().post('/transactions/credit-note').send({ originalTransactionId: s.id, amount: -10, reason: 'a' }).expect(400);
    });
  });

  describe('paginación con saldo calculado en SQL', () => {
    let customerId: string;

    beforeAll(async () => {
      customerId = await newCustomer();
      // 3 ventas y 2 cobros parciales: 3 + 3 + 4 = 10 asientos en Cuentas por Cobrar del cliente (con IVA y ventas, más)
      for (const amount of [1_000, 2_000, 3_000]) await sale(customerId, amount);
      const first = (await ds.getRepository(DebtCommitment).find({ order: { createdAt: 'ASC' } })).filter((c) => c.status === DebtStatus.PENDING);
      const mine = first.slice(-3);
      await pay(mine[0].id, 400);
      await pay(mine[1].id, 500);
    });

    it('el libro mayor pagina sin perder el saldo acumulado ni los totales', async () => {
      const all = (await api().get('/accounting/ledger-entries?limit=200').expect(200)).body;
      const pages: Array<{ entries: Array<{ id: string; runningBalance: number }> }> = [];
      for (let page = 1; page <= 3; page++) {
        pages.push((await api().get(`/accounting/ledger-entries?limit=4&page=${page}`).expect(200)).body);
      }

      expect(pages[0].entries).toHaveLength(4);
      // Las páginas, puestas una tras otra, son el comienzo exacto del libro completo, con el mismo saldo.
      const joined = pages.flatMap((p) => p.entries).map((e) => [e.id, e.runningBalance]);
      expect(joined).toEqual(all.entries.slice(0, 12).map((e: { id: string; runningBalance: number }) => [e.id, e.runningBalance]));

      const body = (await api().get('/accounting/ledger-entries?limit=4&page=2').expect(200)).body;
      expect(body).toMatchObject({ page: 2, limit: 4, count: 4, total: all.total });
      expect(body.totals).toEqual(all.totals); // los totales son de todo el filtro, no de la página
      expect(body.totalPages).toBe(Math.ceil(all.total / 4));
      // El libro cuadra: la diferencia entre débitos y créditos es 0.
      expect(all.totals.totalDebit).toBe(all.totals.totalCredit);
    });

    it('filtra por cuenta, con totales y saldo del filtro', async () => {
      const res = (await api().get(`/accounting/ledger-entries?accountCode=${AccountCodes.SALES}&limit=2`).expect(200)).body;
      expect(res.entries.every((e: { accountCode: string }) => e.accountCode === AccountCodes.SALES)).toBe(true);
      const last = (await api().get(`/accounting/ledger-entries?accountCode=${AccountCodes.SALES}&limit=200`).expect(200)).body;
      expect(last.entries[last.entries.length - 1].runningBalance).toBe(last.totals.totalDebit - last.totals.totalCredit);
    });

    it('limita el tamaño de página y tolera valores inválidos', async () => {
      expect((await api().get('/accounting/ledger-entries?limit=100000').expect(200)).body.limit).toBe(200);
      const bad = (await api().get('/accounting/ledger-entries?limit=abc&page=-3').expect(200)).body;
      expect(bad).toMatchObject({ page: 1, limit: 25 });
    });

    it('el estado de cuenta pagina con el saldo correcto en cada página', async () => {
      const full = (await api().get(`/transactions/customer/${customerId}/statement?limit=500`).expect(200)).body.data;
      expect(full.total).toBe(full.movements.length);
      expect(full.balance).toBe(await balanceOf(customerId));
      expect(full.movements[full.movements.length - 1].balance).toBe(full.balance);

      const p1 = (await api().get(`/transactions/customer/${customerId}/statement?limit=2&page=1`).expect(200)).body.data;
      const p2 = (await api().get(`/transactions/customer/${customerId}/statement?limit=2&page=2`).expect(200)).body.data;
      expect(p1.balance).toBe(full.balance); // el saldo final no depende de la página
      expect([...p1.movements, ...p2.movements]).toEqual(full.movements.slice(0, 4));
      expect(p1.totalPages).toBe(Math.ceil(full.total / 2));
    });
  });

  describe('concurrencia', () => {
    it('cobros parciales simultáneos de distintos compromisos no pierden saldo', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000, [250, 250, 250, 250]);
      const commitments = await commitmentsOf(s.id);
      const responses = await Promise.all(
        commitments.map((c) =>
          api().post('/transactions/payment').send({ debtCommitmentId: c.id, amount: 250, paymentMethod: 'CASH' }),
        ),
      );
      expect(responses.map((r) => r.status)).toEqual([201, 201, 201, 201]);
      for (const r of responses) await waitForLedger(r.body.data.id);

      expect(await balanceOf(customerId)).toBe(0);
      expect((await ds.getRepository(Transaction).findOneOrFail({ where: { id: s.id } })).status).toBe(TransactionStatus.PAID);
      await expectConsistent(customerId);
    });

    it('una nota de crédito y una anulación simultáneas sobre la misma venta no corrompen el saldo', async () => {
      const customerId = await newCustomer();
      const s = await sale(customerId, 1_000);
      await Promise.all([
        api().post('/transactions/credit-note').send({ originalTransactionId: s.id, amount: 400, reason: 'a' }),
        api().post('/transactions/void').send({ transactionId: s.id, reason: 'b' }),
      ]);
      expect(await balanceOf(customerId)).toBe(await net(AR, customerId));
    });
  });
});
