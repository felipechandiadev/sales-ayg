/// <reference types="jest" />
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { User, UserRole } from '../src/modules/user/domain/user.entity';

/** Recibo de cobro en PDF: formato, alcance por usuario y tipos que no tienen recibo. */
const describeIfDb = process.env.TEST_DB_HOST ? describe : describe.skip;

describeIfDb('Recibo de cobro (PDF)', () => {
  let app: INestApplication;
  let admin: string;
  let seller: string;
  let paymentId: string;
  let saleId: string;

  const get = (token: string, url: string) =>
    request(app.getHttpServer()).get(url).set('Authorization', `Bearer ${token}`).buffer(true).parse((res, cb) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => cb(null, Buffer.concat(chunks)));
    });

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    const ds = app.get(DataSource);
    if (!/test/i.test(ds.options.database as string)) throw new Error(`Refusing to reset non-test database "${ds.options.database}"`);
    await ds.dropDatabase();
    await ds.synchronize();

    const users = ds.getRepository(User);
    await users.save(users.create({ userName: 'rc-admin', mail: 'rc@test.local', pass: 'admin-pass', rol: UserRole.ADMIN }));
    await users.save(users.create({ userName: 'rc-seller', mail: 'rcs@test.local', pass: 'seller-pass', rol: UserRole.SELLER }));
    const login = async (u: string, p: string) => (await request(app.getHttpServer()).post('/auth/login').send({ userName: u, pass: p }).expect(201)).body.access_token as string;
    admin = await login('rc-admin', 'admin-pass');
    seller = await login('rc-seller', 'seller-pass');

    const customerId = (await request(app.getHttpServer()).post('/customers').set('Authorization', `Bearer ${admin}`).send({ firstName: 'Cliente', lastName: 'Recibo', creditLimit: 100000 }).expect(201)).body.id;
    const sale = await request(app.getHttpServer())
      .post('/transactions/sale')
      .set('Authorization', `Bearer ${admin}`)
      .send({ customerId, amount: 1000, paymentTerms: [{ dueDate: new Date(Date.now() + 864e5).toISOString(), amount: 1000, paymentMethod: 'CASH' }] })
      .expect(201);
    saleId = sale.body.data.id;
    const commitmentId = (await request(app.getHttpServer()).get(`/transactions/customer/${customerId}/pending-debts`).set('Authorization', `Bearer ${admin}`).expect(200)).body.data[0].id;
    paymentId = (
      await request(app.getHttpServer())
        .post('/transactions/payment')
        .set('Authorization', `Bearer ${admin}`)
        .send({ debtCommitmentId: commitmentId, amount: 400, paymentMethod: 'CASH', reference: 'REF-77', notes: 'Pago en terreno' })
        .expect(201)
    ).body.data.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('el administrador descarga un PDF del cobro', async () => {
    const res = await get(admin, `/transactions/${paymentId}/receipt`).expect(200);
    expect(res.headers['content-type']).toContain('application/pdf');
    expect(res.headers['content-disposition']).toContain('COB-');
    expect((res.body as Buffer).subarray(0, 5).toString()).toBe('%PDF-');
    expect((res.body as Buffer).length).toBeGreaterThan(800);
  });

  it('un vendedor no puede bajar el recibo de un cobro que no registró', async () => {
    await get(seller, `/transactions/${paymentId}/receipt`).expect(404);
  });

  it('solo los cobros tienen recibo', async () => {
    await get(admin, `/transactions/${saleId}/receipt`).expect(400);
  });

  it('un id inexistente o mal escrito se rechaza', async () => {
    await get(admin, '/transactions/00000000-0000-4000-8000-000000000000/receipt').expect(404);
    await get(admin, '/transactions/no-es-uuid/receipt').expect(400);
  });
});
