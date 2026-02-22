import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
// supertest exports a default function; using default import avoids namespace
// callability issues in TS
import request from 'supertest';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtAuthGuard } from '../src/shared/guards/jwt-auth.guard';

import { AppModule } from '../src/app.module';
import { Person } from '../src/modules/person/domain/person.entity';
import { User } from '../src/modules/user/domain/user.entity';
import { Company } from '../src/modules/company/domain/company.entity';
import { Unit } from '../src/modules/unit/domain/unit.entity';
import { Customer } from '../src/modules/customer/domain/customer.entity';
import { Product } from '../src/modules/product/domain/product.entity';
import { Category } from '../src/modules/category/domain/category.entity';
import { Transaction } from '../src/modules/transaction/domain/transaction.entity';
import { DebtCommitment } from '../src/modules/transaction/domain/debt-commitment.entity';
import { Ledger } from '../src/modules/transaction/domain/ledger.entity';

// this e2e file exercises each controller endpoint lightly to ensure they are
// wired correctly. the tests run against a transient sqlite database so they
// do not require any external dependencies and can be executed in CI.

describe('Backend API (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        // override TypeORM configuration to use in-memory sqlite for tests
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [
            Person,
            User,
            Company,
            Unit,
            Customer,
            Product,
            Category,
            Transaction,
            DebtCommitment,
            Ledger,
          ],
          synchronize: true,
        }),
        AppModule, // rest of application modules
      ],
    })
      .overrideGuard(JwtAuthGuard) // bypass auth guards in tests
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleFixture.createNestApplication();
    // global pipes replicate production behavior
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /products should return an array', async () => {
    const res = await request(app.getHttpServer()).get('/products').expect(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  // create supporting unit and category for product tests
  let unitId: string;
  let categoryId: string;
  let productId: string;

  it('POST /units and /categories to prepare data', async () => {
    // unit requires dimension and conversionFactor according to DTO
    const unitRes = await request(app.getHttpServer())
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

    const catRes = await request(app.getHttpServer())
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
    const createRes = await request(app.getHttpServer())
      .post('/products')
      .field('name', 'Test Product')
      .field('price', 100)
      .field('unitId', unitId)
      .field('categoryId', categoryId);
    if (createRes.status !== 201) {
      // console.error is mocked; use stdout directly so we can inspect the body
      process.stdout.write(`product create failed status=${createRes.status} body=${JSON.stringify(createRes.body)}\n`);
    }
    expect(createRes.status).toBe(201);
    productId = createRes.body.data.id;
    expect(createRes.body.data.name).toBe('Test Product');

    // read single
    const getRes = await request(app.getHttpServer())
      .get(`/products/${productId}`)
      .expect(200);
    expect(getRes.body.data.id).toBe(productId);

    // update name/price first
    const updateRes = await request(app.getHttpServer())
      .patch(`/products/${productId}`)
      .send({ name: 'Updated Product', price: 150 })
      .expect(200);
    expect(updateRes.body.data.name).toBe('Updated Product');
    expect(updateRes.body.data.price).toBe(150);

    // now change category to a new one
    const cat2Res = await request(app.getHttpServer())
      .post('/categories')
      .send({ name: 'Second Category' })
      .expect(201);
    const newCatId = cat2Res.body.data.id;

    const changeCatRes = await request(app.getHttpServer())
      .patch(`/products/${productId}`)
      .send({ categoryId: newCatId })
      .expect(200);
    expect(changeCatRes.body.data.categoryId).toBe(newCatId);

    // delete
    await request(app.getHttpServer()).delete(`/products/${productId}`).expect(200);

    // verify gone
    const listRes = await request(app.getHttpServer()).get('/products').expect(200);
    const ids = listRes.body.data.map((p: any) => p.id);
    expect(ids).not.toContain(productId);
  });

  it('GET /categories should return an array', async () => {
    const res = await request(app.getHttpServer()).get('/categories').expect(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /units should return an array', async () => {
    const res = await request(app.getHttpServer()).get('/units').expect(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /customers should return an array', async () => {
    const res = await request(app.getHttpServer()).get('/customers').expect(200);
    // controller returns raw list, not wrapped
    expect(Array.isArray(res.body) || Array.isArray(res.body.data)).toBe(true);
  });

  it('GET /users should return an array', async () => {
    const res = await request(app.getHttpServer()).get('/users').expect(200);
    expect(Array.isArray(res.body) || Array.isArray(res.body.data)).toBe(true);
  });

  // more endpoints (auth, transactions, etc.) can be added here following the
  // same pattern.
});
