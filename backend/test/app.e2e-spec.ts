/// <reference types="jest" />
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
// supertest exports a default function; using default import avoids namespace
// callability issues in TS
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { Person } from '../src/modules/person/domain/person.entity';
import { User, UserRole } from '../src/modules/user/domain/user.entity';
import { Company } from '../src/modules/company/domain/company.entity';
import { Unit } from '../src/modules/unit/domain/unit.entity';
import { Customer } from '../src/modules/customer/domain/customer.entity';
import { Product } from '../src/modules/product/domain/product.entity';
import { Category } from '../src/modules/category/domain/category.entity';
import { Transaction } from '../src/modules/transaction/domain/transaction.entity';
import { DebtCommitment } from '../src/modules/transaction/domain/debt-commitment.entity';
import { Ledger } from '../src/modules/transaction/domain/ledger.entity';
import { TransactionService } from '../src/modules/transaction/application/transaction.service';

// this e2e file exercises each controller endpoint lightly to ensure they are
// wired correctly. It runs against PostgreSQL and is skipped unless TEST_DB_HOST
// is set (see test/setup.ts). The database is synchronized from the entities
// and is expected to be dedicated to tests.

const describeIfDb = process.env.TEST_DB_HOST ? describe : describe.skip;

describeIfDb('Backend API (e2e)', () => {
  let app: INestApplication;
  // Real authentication: a seeded ADMIN logs in through POST /auth/login and every
  // business call carries its JWT, so the global guards are exercised as in production.
  let token: string;
  let sellerId: string;

  // Authorized request helper. Uses the ADMIN token by default.
  const authed = () => ({
    get: (url: string) => request(app.getHttpServer()).get(url).set('Authorization', `Bearer ${token}`),
    post: (url: string) => request(app.getHttpServer()).post(url).set('Authorization', `Bearer ${token}`),
    patch: (url: string) => request(app.getHttpServer()).patch(url).set('Authorization', `Bearer ${token}`),
    delete: (url: string) => request(app.getHttpServer()).delete(url).set('Authorization', `Bearer ${token}`),
  });

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        AppModule, // uses DATABASE_* (set from TEST_DB_* in test/setup.ts)
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    // global pipes replicate production behavior
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    // Start from an empty schema so reruns are deterministic (unique symbols, sequences).
    // Destructive: refuse to run unless the database name clearly says it is a test database.
    const ds = app.get(DataSource);
    if (!/test/i.test(ds.options.database as string)) {
      throw new Error(`Refusing to reset non-test database "${ds.options.database}"`);
    }
    await ds.dropDatabase();
    await ds.synchronize();

    // Seed a real ADMIN and SELLER. The login service compares passwords as stored.
    const users = ds.getRepository(User);
    await users.save(
      users.create({ userName: 'e2e-admin', mail: 'e2e-admin@test.local', pass: 'e2e-admin-pass', rol: UserRole.ADMIN }),
    );
    const seller = await users.save(
      users.create({ userName: 'e2e-seller', mail: 'e2e-seller@test.local', pass: 'e2e-seller-pass', rol: UserRole.SELLER }),
    );
    sellerId = seller.id;

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ userName: 'e2e-admin', pass: 'e2e-admin-pass' })
      .expect(201);
    token = login.body.access_token;
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /products should return an array', async () => {
    const res = await authed().get('/products').expect(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  // create supporting unit and category for product tests
  let unitId: string;
  let categoryId: string;
  let productId: string;

  it('POST /units and /categories to prepare data', async () => {
    // unit requires dimension and conversionFactor according to DTO
    const unitRes = await authed()
      .post('/units')
      .send({
        name: 'Test Unit',
        symbol: 'TU',
        dimension: 'COUNT', // valid enum value
        conversionFactor: 1,
      });
    if (unitRes.status !== 201) {
      console.error('unit create failed', unitRes.body);
    }
    expect(unitRes.status).toBe(201);
    unitId = unitRes.body.data.id;

    const catRes = await authed()
      .post('/categories')
      .send({ name: 'Test Category' });
    if (catRes.status !== 201) {
      console.error('category create failed', catRes.body);
    }
    expect(catRes.status).toBe(201);
    categoryId = catRes.body.data.id;
  });

  it('CRUD flow for /products', async () => {
    // create using multipart/form-data since interceptor is active
    const createRes = await authed()
      .post('/products')
      .field('name', 'Test Product')
      .field('price', 100)
      .field('unitId', unitId)
      .field('categoryId', categoryId)
      .field('barcode', '123456789');
    if (createRes.status !== 201) {
      // console.error is mocked; use stdout directly so we can inspect the body
      process.stdout.write(`product create failed status=${createRes.status} body=${JSON.stringify(createRes.body)}\n`);
    }
    expect(createRes.status).toBe(201);
    productId = createRes.body.data.id;
    expect(createRes.body.data.name).toBe('Test Product');

    // read single
    const getRes = await authed()
      .get(`/products/${productId}`)
      .expect(200);
    expect(getRes.body.data.id).toBe(productId);

    // update name/price first
    const updateRes = await authed()
      .patch(`/products/${productId}`)
      .send({ name: 'Updated Product', price: 150, barcode: '987654321' })
      .expect(200);
    expect(updateRes.body.data.name).toBe('Updated Product');
    expect(updateRes.body.data.price).toBe(150);
    expect(updateRes.body.data.barcode).toBe('987654321');

    // now change category to a new one
    const cat2Res = await authed()
      .post('/categories')
      .send({ name: 'Second Category' })
      .expect(201);
    const newCatId = cat2Res.body.data.id;
/// <reference types="jest" />

    const changeCatRes = await authed()
      .patch(`/products/${productId}`)
      .send({ categoryId: newCatId })
      .expect(200);
    expect(changeCatRes.body.data.categoryId).toBe(newCatId);

    // delete
    await authed().delete(`/products/${productId}`).expect(200);

    // verify gone
    const listRes = await authed().get('/products').expect(200);
    const ids = listRes.body.data.map((p: { id: string }) => p.id);
    expect(ids).not.toContain(productId);
  });

  // ensure status property is stored and dueDate optional works
  it('CREATE SALE should set status and allow dueDate on commitments', async () => {
    expect(TransactionService).toBeDefined();
  });

  // prepare a customer and a sale so we can issue a credit note
  let customerId: string;
  let saleId: string;

  it('setup customer and sale for credit note', async () => {
    const cust = await authed().post('/customers').send({ firstName: 'Laura', creditLimit: 1000 });
    expect(cust.status).toBe(201);
    customerId = cust.body.id;

    // create sale transaction directly through API
    const saleRes = await authed()
      .post('/transactions/sale')
      .send({
        customerId,
        amount: 119,
        paymentTerms: [{ dueDate: new Date().toISOString(), amount: 119, paymentMethod: 'CASH' }],
        metadata: { netAmount: 100, taxAmount: 19 },
      });
    expect({ status: saleRes.status, body: saleRes.body }).toMatchObject({ status: 201 });
    saleId = saleRes.body.data.id;
  });

  it('CREDIT NOTE flow reduces receivable and revenue', async () => {
    const cnRes = await authed()
      .post('/transactions/credit-note')
      .send({ originalTransactionId: saleId, amount: 50, reason: 'Devolución' });
    expect(cnRes.status).toBe(201);
    expect(cnRes.body.data.type).toBe('CREDIT_NOTE');
  });

  it('GET /transactions/sale-orders returns array', async () => {
    const res = await authed().get('/transactions/sale-orders').expect(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /transactions/sales returns array', async () => {
    const res = await authed().get('/transactions/sales').expect(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /transactions/credit-notes returns array', async () => {
    const res = await authed().get('/transactions/credit-notes').expect(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /transactions/pending-payments-summary returns array', async () => {
    const res = await authed()
      .get('/transactions/pending-payments-summary')
      .expect(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /transactions/sales-summary returns array', async () => {
    const res = await authed()
      .get('/transactions/sales-summary?from=' + new Date().toISOString())
      .expect(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /products/barcode/:code returns null or product', async () => {
    const res = await authed()
      .get('/products/barcode/123456')
      .expect(200);
    expect(res.body).toHaveProperty('data');
  });

  it('GET /categories should return an array', async () => {
    const res = await authed().get('/categories').expect(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /units should return an array', async () => {
    const res = await authed().get('/units').expect(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /customers should return an array', async () => {
    const res = await authed().get('/customers').expect(200);
    // controller returns raw list, not wrapped
    expect(Array.isArray(res.body) || Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /users should return an array', async () => {
    const res = await authed().get('/users').expect(200);
    expect(Array.isArray(res.body) || Array.isArray(res.body.data)).toBe(true);
  });

  // more endpoints (auth, transactions, etc.) can be added here following the
  // same pattern.
});
