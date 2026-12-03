/// <reference types="jest" />
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { User, UserRole } from '../src/modules/user/domain/user.entity';
import { Person } from '../src/modules/person/domain/person.entity';
import { Customer } from '../src/modules/customer/domain/customer.entity';
import { Media } from '../src/modules/media/domain/media.entity';
import { Transaction } from '../src/modules/transaction/domain/transaction.entity';
import { TransactionType, TransactionStatus, PaymentMethod } from '../src/shared/enums/transaction.enums';

/** Pagos recibidos, notas de crédito y caja de vendedores: paginación en SQL, comprobantes y alcance por rol. */
const describeIfDb = process.env.TEST_DB_HOST ? describe : describe.skip;

describeIfDb('Pagos recibidos, notas de crédito y caja de vendedores', () => {
  let app: INestApplication;
  let admin: string;
  let sellerA: string;
  let mediaId: string;

  const get = (token: string, url: string) => request(app.getHttpServer()).get(url).set('Authorization', `Bearer ${token}`);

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
    await users.save(users.create({ userName: 'le-admin', mail: 'le@test.local', pass: 'admin-pass', rol: UserRole.ADMIN }));
    const a = await users.save(users.create({ userName: 'le-seller-a', mail: 'lea@test.local', pass: 'pass-a-1', rol: UserRole.SELLER }));
    const b = await users.save(users.create({ userName: 'le-seller-b', mail: 'leb@test.local', pass: 'pass-b-1', rol: UserRole.SELLER }));
    const login = async (u: string, p: string) => (await request(app.getHttpServer()).post('/auth/login').send({ userName: u, pass: p }).expect(201)).body.access_token as string;
    admin = await login('le-admin', 'admin-pass');
    sellerA = await login('le-seller-a', 'pass-a-1');

    const persons = ds.getRepository(Person);
    const person = await persons.save(persons.create({ firstName: 'Pagador', lastName: 'Uno' } as Person));
    const customerId = (await ds.getRepository(Customer).save(ds.getRepository(Customer).create({ id: person.id } as Customer))).id;

    const media = await ds.getRepository(Media).save(
      ds.getRepository(Media).create({ originalName: 'recibo.pdf', fileName: 'recibo.pdf', mimeType: 'application/pdf', size: 10, storageType: 'LOCAL', entityType: 'payment', entityId: 'x' } as Media),
    );
    mediaId = media.id;

    const repo = ds.getRepository(Transaction);
    const mk = (n: number, type: TransactionType, userId: string, extra: Partial<Transaction> = {}) =>
      repo.save(repo.create({ documentNumber: `${type.slice(0, 3)}-${n}`, type, status: TransactionStatus.PAID, customerId, userId, amount: 100 * n, ...extra } as Transaction));
    for (let n = 1; n <= 7; n++) {
      await mk(n, TransactionType.CUSTOMER_PAYMENT, n % 2 ? a.id : b.id, {
        paymentMethod: n % 2 ? PaymentMethod.CASH : PaymentMethod.CHECK,
        metadata: n === 3 ? { mediaIds: [mediaId, '00000000-0000-4000-8000-000000000000'] } : undefined,
      });
      await mk(n, TransactionType.CREDIT_NOTE, a.id);
    }
    await mk(8, TransactionType.CASH_SETTLEMENT, b.id);
    await mk(9, TransactionType.SALE, b.id);
  });

  afterAll(async () => {
    await app.close();
  });

  it('pagos recibidos: pagina, ordena y trae el total', async () => {
    const res = (await get(admin, '/transactions/received-payments?limit=3&page=2&sortField=amount&sort=asc').expect(200)).body;
    expect(res).toMatchObject({ total: 7, page: 2, limit: 3 });
    expect(res.data.map((r: { amount: number }) => r.amount)).toEqual([400, 500, 600]);
  });

  it('pagos recibidos: filtra por método de pago y busca por documento', async () => {
    const cash = (await get(admin, `/transactions/received-payments?limit=100&filters=${encodeURIComponent('paymentMethod-CASH')}`).expect(200)).body;
    expect(cash.total).toBe(4);
    expect(cash.data.every((r: { paymentMethod: string }) => r.paymentMethod === 'CASH')).toBe(true);
    const found = (await get(admin, '/transactions/received-payments?search=CUS-5').expect(200)).body;
    expect(found.data.map((r: { documentNumber: string }) => r.documentNumber)).toEqual(['CUS-5']);
  });

  it('pagos recibidos: trae los comprobantes guardados en metadata.mediaIds e ignora los que no existen', async () => {
    const res = (await get(admin, '/transactions/received-payments?limit=100').expect(200)).body;
    const withMedia = res.data.find((r: { documentNumber: string }) => r.documentNumber === 'CUS-3');
    expect(withMedia.mediaCount).toBe(1);
    expect(withMedia.attachedMedia[0]).toMatchObject({ id: mediaId, fileName: 'recibo.pdf', mimeType: 'application/pdf' });
    expect(res.data.filter((r: { mediaCount: number }) => r.mediaCount > 0)).toHaveLength(1);
  });

  it('pagos recibidos y notas de crédito son solo para administradores', async () => {
    await get(sellerA, '/transactions/received-payments').expect(403);
    await get(sellerA, '/transactions/credit-notes').expect(403);
  });

  it('notas de crédito: pagina con total y solo trae notas de crédito', async () => {
    const res = (await get(admin, '/transactions/credit-notes?limit=3&page=3&sortField=amount&sort=desc').expect(200)).body;
    expect(res).toMatchObject({ total: 7, page: 3, limit: 3 });
    expect(res.data.map((r: { amount: number; type: string }) => [r.type, r.amount])).toEqual([['CREDIT_NOTE', 100]]);
  });

  it('caja de vendedores: el vendedor solo ve lo suyo y el administrador ve todo', async () => {
    const all = (await get(admin, '/transactions/salesperson-cash').expect(200)).body.data;
    // pagos (7) + rendición (1) + venta pagada (1); las notas de crédito no son caja
    expect(all).toHaveLength(9);
    const mine = (await get(sellerA, '/transactions/salesperson-cash').expect(200)).body.data;
    expect(mine).toHaveLength(4);
    expect(new Set(mine.map((m: { userId: string }) => m.userId)).size).toBe(1);
  });
});
