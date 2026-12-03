/// <reference types="jest" />
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { User, UserRole } from '../src/modules/user/domain/user.entity';
import { Transaction } from '../src/modules/transaction/domain/transaction.entity';
import { Notification } from '../src/modules/notification/domain/notification.entity';
import { TransactionType, TransactionStatus, PaymentMethod } from '../src/shared/enums/transaction.enums';

/**
 * Rendición de caja del vendedor, contra PostgreSQL. Se omite si no hay TEST_DB_HOST.
 * Los cobros se insertan directo en la base: lo que se prueba es el saldo y el flujo de la rendición,
 * no el registro de pagos (que ya cubren los tests de dinero).
 */
const describeIfDb = process.env.TEST_DB_HOST ? describe : describe.skip;

describeIfDb('Cash settlements (rendición de caja)', () => {
  let app: INestApplication;
  let ds: DataSource;
  let adminToken: string;
  let sellerToken: string;
  let otherSellerToken: string;
  let sellerId: string;
  let customerId: string;
  let docCounter = 0;

  const http = (token: string) => ({
    get: (url: string) => request(app.getHttpServer()).get(url).set('Authorization', `Bearer ${token}`),
    post: (url: string) => request(app.getHttpServer()).post(url).set('Authorization', `Bearer ${token}`),
  });

  async function collect(userId: string, amount: number, method: PaymentMethod, extra: Partial<Transaction> = {}) {
    const repo = ds.getRepository(Transaction);
    await repo.save(
      repo.create({
        documentNumber: `COB-T${++docCounter}`,
        type: TransactionType.CUSTOMER_PAYMENT,
        status: TransactionStatus.PAID,
        customerId,
        userId,
        amount,
        paymentMethod: method,
        ...extra,
      }),
    );
  }

  async function login(userName: string, pass: string) {
    return (await request(app.getHttpServer()).post('/auth/login').send({ userName, pass }).expect(201)).body
      .access_token as string;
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
    await users.save(users.create({ userName: 'cs-admin', mail: 'cs-admin@test.local', pass: 'cs-pass', rol: UserRole.ADMIN }));
    const seller = await users.save(users.create({ userName: 'cs-seller', mail: 'cs-seller@test.local', pass: 'cs-pass', rol: UserRole.SELLER }));
    await users.save(users.create({ userName: 'cs-seller2', mail: 'cs-seller2@test.local', pass: 'cs-pass', rol: UserRole.SELLER }));
    sellerId = seller.id;

    adminToken = await login('cs-admin', 'cs-pass');
    sellerToken = await login('cs-seller', 'cs-pass');
    otherSellerToken = await login('cs-seller2', 'cs-pass');

    customerId = (
      await http(adminToken).post('/customers').send({ firstName: 'Cliente', lastName: 'Caja', creditLimit: 100000 }).expect(201)
    ).body.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('a seller with nothing collected cannot settle', async () => {
    const res = await http(sellerToken).post('/cash-settlements').send({ amount: 1000 });
    expect(res.status).toBe(400);
  });

  it('the balance counts cash and cheques only, not transfers or voided payments', async () => {
    await collect(sellerId, 10000, PaymentMethod.CASH);
    await collect(sellerId, 5000, PaymentMethod.CHECK);
    await collect(sellerId, 7000, PaymentMethod.TRANSFER);
    await collect(sellerId, 3000, PaymentMethod.CASH, { isVoided: true });

    const { data } = (await http(sellerToken).get('/cash-settlements/my-balance').expect(200)).body;
    expect(data.available).toBe(15000);
    expect(data.collected).toBe(15000);
    // "Recaudado del mes" sí incluye la transferencia (todo lo cobrado), pero no el pago anulado.
    expect(data.collectedThisMonth).toBe(22000);
  });

  it("another seller's balance is not affected", async () => {
    const { data } = (await http(otherSellerToken).get('/cash-settlements/my-balance').expect(200)).body;
    expect(data.available).toBe(0);
  });

  it('cannot settle more than the cash in hand', async () => {
    const res = await http(sellerToken).post('/cash-settlements').send({ amount: 15001 });
    expect(res.status).toBe(400);
  });

  it('settling less than the cash in hand requires a note', async () => {
    const res = await http(sellerToken).post('/cash-settlements').send({ amount: 10000 });
    expect(res.status).toBe(400);
    expect(res.body.message).toContain('diferencia');
  });

  it('a settlement is created pending and reduces what the seller can still settle', async () => {
    const res = await http(sellerToken)
      .post('/cash-settlements')
      .send({ amount: 10000, notes: 'Me quedé con 5.000 para el flete' })
      .expect(201);
    expect(res.body.data.status).toBe('PENDING');
    expect(res.body.data.documentNumber).toMatch(/^LIQ-\d{6}$/);
    expect(res.body.data.expectedAmount).toBe(15000);
    expect(res.body.data.difference).toBe(5000);

    const { data } = (await http(sellerToken).get('/cash-settlements/my-balance').expect(200)).body;
    expect(data.pending).toBe(10000);
    expect(data.available).toBe(5000);
  });

  it('two simultaneous settlements cannot settle the same money', async () => {
    await collect(otherSellerIdOf(), 8000, PaymentMethod.CASH);
    const [a, b] = await Promise.all([
      http(otherSellerToken).post('/cash-settlements').send({ amount: 8000 }),
      http(otherSellerToken).post('/cash-settlements').send({ amount: 8000 }),
    ]);
    expect([a.status, b.status].sort()).toEqual([201, 400]);
  });

  it('a seller sees only their own settlements; only the admin lists all and sees balances', async () => {
    const mine = (await http(sellerToken).get('/cash-settlements/mine').expect(200)).body.data;
    expect(mine).toHaveLength(1);
    await http(sellerToken).get('/cash-settlements').expect(403);
    await http(sellerToken).get('/cash-settlements/balances').expect(403);

    const all = (await http(adminToken).get('/cash-settlements?status=PENDING').expect(200)).body.data;
    expect(all.length).toBeGreaterThanOrEqual(2);
    const balances = (await http(adminToken).get('/cash-settlements/balances').expect(200)).body.data;
    expect(balances.find((b: { userId: string }) => b.userId === sellerId).pending).toBe(10000);
  });

  it('a seller cannot confirm or reject', async () => {
    const [first] = (await http(sellerToken).get('/cash-settlements/mine').expect(200)).body.data;
    await http(sellerToken).post(`/cash-settlements/${first.id}/confirm`).expect(403);
    await http(sellerToken).post(`/cash-settlements/${first.id}/reject`).send({ reason: 'x' }).expect(403);
  });

  it('rejecting needs a reason and gives the money back to the seller', async () => {
    const [first] = (await http(sellerToken).get('/cash-settlements/mine').expect(200)).body.data;
    await http(adminToken).post(`/cash-settlements/${first.id}/reject`).send({ reason: '' }).expect(400);
    const res = await http(adminToken)
      .post(`/cash-settlements/${first.id}/reject`)
      .send({ reason: 'El monto no coincide' })
      .expect(201);
    expect(res.body.data.status).toBe('REJECTED');
    expect(res.body.data.rejectionReason).toBe('El monto no coincide');

    const { data } = (await http(sellerToken).get('/cash-settlements/my-balance').expect(200)).body;
    expect(data.pending).toBe(0);
    expect(data.available).toBe(15000);
  });

  it('a reviewed settlement cannot be reviewed again', async () => {
    const [first] = (await http(sellerToken).get('/cash-settlements/mine').expect(200)).body.data;
    const res = await http(adminToken).post(`/cash-settlements/${first.id}/confirm`);
    expect(res.status).toBe(409);
  });

  it('confirming keeps the money out of the seller balance', async () => {
    const created = (
      await http(sellerToken).post('/cash-settlements').send({ amount: 15000 }).expect(201)
    ).body.data;
    const res = await http(adminToken).post(`/cash-settlements/${created.id}/confirm`).expect(201);
    expect(res.body.data.status).toBe('CONFIRMED');
    expect(res.body.data.reviewedAt).toBeTruthy();

    const { data } = (await http(sellerToken).get('/cash-settlements/my-balance').expect(200)).body;
    expect(data.confirmed).toBe(15000);
    expect(data.available).toBe(0);
  });

  describe('notifications', () => {
    /** Los listeners corren en segundo plano: se espera a que la notificación aparezca. */
    async function notificationsOf(userId: string, type: string): Promise<Notification[]> {
      for (let attempt = 0; attempt < 20; attempt++) {
        const found = await ds.getRepository(Notification).find({ where: { user: { id: userId }, type } });
        if (found.length > 0) return found;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      return [];
    }

    it('the admins are told when a seller submits, and the seller when it is confirmed or rejected', async () => {
      const adminId = (await ds.getRepository(User).findOneByOrFail({ userName: 'cs-admin' })).id;
      const sellerTwoId = otherSellerIdOf();

      // El vendedor 2 ya tiene una rendición pendiente (test de concurrencia): se rechaza y se vuelve a rendir.
      const submitted = await notificationsOf(adminId, 'cash_settlement_submitted');
      expect(submitted.length).toBeGreaterThanOrEqual(1);
      expect(submitted[0].action).toBe('/admin/accounting/cash-settlements');

      const [pending] = (await http(otherSellerToken).get('/cash-settlements/mine').expect(200)).body.data;
      await http(adminToken).post(`/cash-settlements/${pending.id}/reject`).send({ reason: 'Falta comprobante' }).expect(201);
      const rejected = await notificationsOf(sellerTwoId, 'cash_settlement_rejected');
      expect(rejected).toHaveLength(1);
      expect(rejected[0].message).toContain('Falta comprobante');
      expect(rejected[0].action).toBe('/rendicion');

      const again = (await http(otherSellerToken).post('/cash-settlements').send({ amount: 8000 }).expect(201)).body.data;
      await http(adminToken).post(`/cash-settlements/${again.id}/confirm`).expect(201);
      expect(await notificationsOf(sellerTwoId, 'cash_settlement_confirmed')).toHaveLength(1);
    });
  });

  function otherSellerIdOf(): string {
    const payload = JSON.parse(Buffer.from(otherSellerToken.split('.')[1], 'base64').toString());
    return payload.sub;
  }
});
