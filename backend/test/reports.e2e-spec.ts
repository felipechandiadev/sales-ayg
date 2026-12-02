/// <reference types="jest" />
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { DateTime } from 'luxon';

import { AppModule } from '../src/app.module';
import { User, UserRole } from '../src/modules/user/domain/user.entity';
import { Seller } from '../src/modules/seller/domain/seller.entity';
import { Customer } from '../src/modules/customer/domain/customer.entity';
import { Category } from '../src/modules/category/domain/category.entity';
import { Product } from '../src/modules/product/domain/product.entity';
import { Unit, UnitDimension } from '../src/modules/unit/domain/unit.entity';
import { Transaction } from '../src/modules/transaction/domain/transaction.entity';
import { Payment } from '../src/modules/payments/domain/payment.entity';
import { TransactionType, TransactionStatus } from '../src/shared/enums/transaction.enums';

/**
 * Reportes contra PostgreSQL real: flujo de caja, analítica por vendedor, seguridad, rangos y
 * paginación/orden de clientes. Los datos se crean con repositorios y la fecha de cada movimiento
 * se fija con SQL, para que el test controle qué cae en el periodo actual y cuál en el anterior.
 * Solo corre si TEST_DB_HOST está definido y la base contiene "test" en el nombre.
 */
const describeIfDb = process.env.TEST_DB_HOST ? describe : describe.skip;

const TZ = 'America/Santiago';
const today = DateTime.now().setZone(TZ).startOf('day');
const fmt = (d: DateTime) => d.toISODate()!;
const FROM = fmt(today.minus({ days: 6 })); // periodo actual de 7 días
const TO = fmt(today);
const PREV_DAY = today.minus({ days: 10 }); // dentro del periodo anterior (today-13 .. today-7)

describeIfDb('Reports against PostgreSQL', () => {
  let app: INestApplication;
  let ds: DataSource;
  let adminToken: string;
  let sellerAToken: string;
  let sellerAUserId: string;
  let sellerBUserId: string;
  let sellerAId: string;
  let sellerBId: string;
  let customerId: string;
  let arrozId: string;
  let aceiteId: string;
  let docSeq = 0;

  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  async function login(userName: string, pass: string): Promise<string> {
    const res = await request(app.getHttpServer()).post('/auth/login').send({ userName, pass }).expect(201);
    return res.body.access_token;
  }

  /** Crea una transacción y fija su fecha de creación (createdAt la asigna la base). */
  async function transaction(
    partial: Partial<Transaction> & { type: TransactionType; amount: number; userId: string },
    day: DateTime,
  ): Promise<void> {
    const repo = ds.getRepository(Transaction);
    const saved = await repo.save(
      repo.create({
        documentNumber: `RP-${++docSeq}-${Date.now()}`,
        status: TransactionStatus.PAID,
        customerId,
        ...partial,
      } as Transaction),
    );
    await ds.query('UPDATE transactions SET "createdAt" = $1 WHERE id = $2', [
      day.set({ hour: 12 }).toJSDate(),
      saved.id,
    ]);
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
    const sellers = ds.getRepository(Seller);
    await users.save(users.create({ userName: 'rp-admin', mail: 'rp-admin@test.local', pass: 'admin-pass', rol: UserRole.ADMIN }));
    const userA = await users.save(users.create({ userName: 'rp-seller-a', mail: 'rp-a@test.local', pass: 'pass-a', rol: UserRole.SELLER }));
    const userB = await users.save(users.create({ userName: 'rp-seller-b', mail: 'rp-b@test.local', pass: 'pass-b', rol: UserRole.SELLER }));
    sellerAUserId = userA.id;
    sellerBUserId = userB.id;
    sellerAId = (await sellers.save(sellers.create({ user: userA, commissionPercentage: 10 }))).id;
    sellerBId = (await sellers.save(sellers.create({ user: userB, commissionPercentage: 5 }))).id;

    adminToken = await login('rp-admin', 'admin-pass');
    sellerAToken = await login('rp-seller-a', 'pass-a');

    const customer = await request(app.getHttpServer())
      .post('/customers')
      .set(auth(adminToken))
      .send({ firstName: 'Cliente', lastName: 'Reportes', creditLimit: 100000 })
      .expect(201);
    customerId = customer.body.id;

    const categories = ds.getRepository(Category);
    const units = ds.getRepository(Unit);
    const products = ds.getRepository(Product);
    const granos = await categories.save(categories.create({ name: 'Granos' }));
    const aceites = await categories.save(categories.create({ name: 'Aceites' }));
    const unit = await units.save(
      units.create({ name: 'Saco', symbol: 'sc', dimension: UnitDimension.COUNT, conversionFactor: 1, allowDecimals: false, isBase: true, active: true }),
    );
    arrozId = (await products.save(products.create({ name: 'Arroz Test', unitId: unit.id, categoryId: granos.id, price: 1000 }))).id;
    aceiteId = (await products.save(products.create({ name: 'Aceite Test', unitId: unit.id, categoryId: aceites.id, price: 1000 }))).id;

    // Ventas del periodo actual: A vende granos (50.000) y aceite (10.000); B vende aceite (30.000)
    await transaction(
      {
        type: TransactionType.SALE,
        amount: 60000,
        userId: sellerAUserId,
        metadata: {
          items: [
            { productId: arrozId, productName: 'Arroz Test', quantity: 5, unitPrice: 10000, total: 50000 },
            { productId: aceiteId, productName: 'Aceite Test', quantity: 1, unitPrice: 10000, total: 10000 },
          ],
        },
      },
      today,
    );
    await transaction(
      {
        type: TransactionType.SALE,
        amount: 30000,
        userId: sellerBUserId,
        metadata: { items: [{ productId: aceiteId, productName: 'Aceite Test', quantity: 3, unitPrice: 10000, total: 30000 }] },
      },
      today,
    );
    // Venta anulada: no debe contar
    await transaction({ type: TransactionType.SALE, amount: 99999, userId: sellerBUserId, isVoided: true }, today);
    // Venta del periodo anterior de A: sirve para la variación
    await transaction(
      { type: TransactionType.SALE, amount: 20000, userId: sellerAUserId, metadata: { items: [{ productId: arrozId, productName: 'Arroz Test', quantity: 2, unitPrice: 10000, total: 20000 }] } },
      PREV_DAY,
    );

    // Flujo de caja: cobro de 14.000 hoy; cobro anulado de 5.000 (no cuenta); pago a proveedor de 30.000 hoy
    await transaction({ type: TransactionType.CUSTOMER_PAYMENT, amount: 14000, userId: sellerAUserId }, today);
    await transaction({ type: TransactionType.CUSTOMER_PAYMENT, amount: 5000, userId: sellerAUserId, isVoided: true }, today);
    const payments = ds.getRepository(Payment);
    await payments.save(payments.create({ supplier: 'Proveedor Test', amount: 30000, paymentDate: today.set({ hour: 12 }).toJSDate() }));
  }, 120_000);

  afterAll(async () => {
    await app?.close();
  });

  describe('cash flow', () => {
    it('sums collections, supplier payments and the net, ignoring voided collections', async () => {
      const res = await request(app.getHttpServer())
        .get('/transactions/cash-flow')
        .query({ from: FROM, to: TO })
        .set(auth(adminToken))
        .expect(200);
      expect(res.body.summary).toMatchObject({ totalIngresos: 14000, totalEgresos: 30000, totalNeto: -16000, periodDays: 7 });
    });

    it('keeps days without movement with zero values and a running balance', async () => {
      const res = await request(app.getHttpServer())
        .get('/transactions/cash-flow')
        .query({ from: FROM, to: TO })
        .set(auth(adminToken))
        .expect(200);
      expect(res.body.data).toHaveLength(7);
      const todayRow = res.body.data.find((r: { period: string }) => r.period === TO);
      expect(todayRow).toMatchObject({ ingresos: 14000, egresos: 30000, neto: -16000, balance: -16000 });
      const quietDay = res.body.data.find((r: { period: string }) => r.period === FROM);
      expect(quietDay).toMatchObject({ ingresos: 0, egresos: 0, neto: 0 });
    });
  });

  describe('salesperson analytics', () => {
    it('ranks sellers by sales of the period and excludes voided sales', async () => {
      const res = await request(app.getHttpServer())
        .get('/analytics/salesperson')
        .query({ from: FROM, to: TO })
        .set(auth(adminToken))
        .expect(200);
      expect(res.body.data.map((r: { totalSales: number }) => r.totalSales)).toEqual([60000, 30000]);
      expect(res.body.data.map((r: { ranking: number }) => r.ranking)).toEqual([1, 2]);
      expect(res.body.summary.totalSellers).toBe(2);
      expect(res.body.summary.topSeller.totalSales).toBe(60000);
    });

    it('compares with the previous period of equal length and computes commission', async () => {
      const res = await request(app.getHttpServer())
        .get('/analytics/salesperson')
        .query({ from: FROM, to: TO })
        .set(auth(adminToken))
        .expect(200);
      const a = res.body.data[0];
      const b = res.body.data[1];
      expect(a.growthPercent).toBe(200); // (60000 - 20000) / 20000
      expect(b.growthPercent).toBeNull(); // sin ventas en el periodo anterior: la variación no está definida
      expect(a.commissionEarned).toBe(5042); // 10 % del neto: 60.000 / 1,19 = 50.420
      expect(b.commissionEarned).toBe(1261); // 5 % del neto: 30.000 / 1,19 = 25.210
      expect(a.averageSaleValue).toBe(60000);
    });

    it('reports the product category that sold most for each seller', async () => {
      const res = await request(app.getHttpServer())
        .get('/analytics/salesperson')
        .query({ from: FROM, to: TO })
        .set(auth(adminToken))
        .expect(200);
      expect(res.body.data[0].topProductCategory).toBe('Granos');
      expect(res.body.data[1].topProductCategory).toBe('Aceites');
    });

    it('filters by seller when sellerId is given', async () => {
      const res = await request(app.getHttpServer())
        .get('/analytics/salesperson')
        .query({ from: FROM, to: TO, sellerId: sellerBId })
        .set(auth(adminToken))
        .expect(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].totalSales).toBe(30000);
      expect(sellerAId).toBeDefined();
    });
  });

  describe('access and validation', () => {
    it('requires a token', async () => {
      await request(app.getHttpServer()).get('/transactions/cash-flow').query({ from: FROM, to: TO }).expect(401);
      await request(app.getHttpServer()).get('/analytics/salesperson').query({ from: FROM, to: TO }).expect(401);
    });

    it('is admin only: a seller gets 403 on both reports', async () => {
      await request(app.getHttpServer()).get('/transactions/cash-flow').query({ from: FROM, to: TO }).set(auth(sellerAToken)).expect(403);
      await request(app.getHttpServer()).get('/analytics/salesperson').query({ from: FROM, to: TO }).set(auth(sellerAToken)).expect(403);
    });

    it('rejects a reversed range and a malformed date', async () => {
      await request(app.getHttpServer()).get('/transactions/cash-flow').query({ from: TO, to: FROM }).set(auth(adminToken)).expect(400);
      await request(app.getHttpServer()).get('/analytics/salesperson').query({ from: 'ayer', to: TO }).set(auth(adminToken)).expect(400);
    });
  });

  describe('customer list paging and ordering', () => {
    let ids: string[] = [];

    beforeAll(async () => {
      // cinco clientes con saldos distintos para ordenar por currentBalance
      const repo = ds.getRepository(Customer);
      ids = [];
      for (const [i, balance] of [500, 100, 400, 200, 300].entries()) {
        const res = await request(app.getHttpServer())
          .post('/customers')
          .set(auth(adminToken))
          .send({ firstName: `Orden${i}`, lastName: 'Test', creditLimit: 1000 })
          .expect(201);
        ids.push(res.body.id);
        await repo.update(res.body.id, { currentBalance: balance });
      }
    }, 120_000);

    it('pages through every customer without repeats or gaps', async () => {
      const seen: string[] = [];
      for (const page of [1, 2, 3]) {
        const res = await request(app.getHttpServer())
          .get('/customers')
          .query({ paged: '1', limit: '2', page: String(page) })
          .set(auth(adminToken))
          .expect(200);
        seen.push(...res.body.data.map((c: { id: string }) => c.id));
        expect(res.body.total).toBeGreaterThanOrEqual(6); // el cliente de setup + cinco de este bloque
      }
      expect(new Set(seen).size).toBe(seen.length);
      expect(seen).toEqual(expect.arrayContaining(ids));
    });

    it('sorts by currentBalance in both directions', async () => {
      const asc = await request(app.getHttpServer())
        .get('/customers')
        .query({ paged: '1', limit: '500', sortField: 'currentBalance', sort: 'asc' })
        .set(auth(adminToken))
        .expect(200);
      const balancesAsc = asc.body.data.map((c: { currentBalance: number }) => Number(c.currentBalance));
      expect(balancesAsc).toEqual([...balancesAsc].sort((x, y) => x - y));

      const desc = await request(app.getHttpServer())
        .get('/customers')
        .query({ paged: '1', limit: '500', sortField: 'currentBalance', sort: 'desc' })
        .set(auth(adminToken))
        .expect(200);
      const balancesDesc = desc.body.data.map((c: { currentBalance: number }) => Number(c.currentBalance));
      expect(balancesDesc).toEqual([...balancesDesc].sort((x, y) => y - x));
    });

    it('ignores an unknown sort field instead of failing', async () => {
      await request(app.getHttpServer())
        .get('/customers')
        .query({ paged: '1', limit: '5', sortField: 'id; DROP TABLE customers', sort: 'asc' })
        .set(auth(adminToken))
        .expect(200);
    });
  });
});
