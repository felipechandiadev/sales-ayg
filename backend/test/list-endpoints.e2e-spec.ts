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

describeIfDb('Cuentas por cobrar (pending-payments-summary)', () => {
  let app: INestApplication;
  let admin: string;
  let sellerA: string;
  let sellerAUserId: string;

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
    await users.save(users.create({ userName: 'ar-admin', mail: 'ar@test.local', pass: 'admin-pass', rol: UserRole.ADMIN }));
    const a = await users.save(users.create({ userName: 'ar-seller-a', mail: 'ara@test.local', pass: 'pass-a-1', rol: UserRole.SELLER }));
    const b = await users.save(users.create({ userName: 'ar-seller-b', mail: 'arb@test.local', pass: 'pass-b-1', rol: UserRole.SELLER }));
    sellerAUserId = a.id;
    const login = async (u: string, p: string) => (await request(app.getHttpServer()).post('/auth/login').send({ userName: u, pass: p }).expect(201)).body.access_token as string;
    admin = await login('ar-admin', 'admin-pass');
    sellerA = await login('ar-seller-a', 'pass-a-1');

    const persons = ds.getRepository(Person);
    const customers = ds.getRepository(Customer);
    const mkCustomer = async (p: Partial<Person>) => (await customers.save(customers.create({ id: (await persons.save(persons.create(p as Person))).id } as Customer))).id;
    const cZ = await mkCustomer({ firstName: 'Zoe', lastName: 'Zapata' });
    const cA = await mkCustomer({ firstName: 'Ana', lastName: 'Araya', businessName: 'Agro Ltda' });

    const admin2 = await users.findOneOrFail({ where: { userName: 'ar-admin' } });
    const res = await Promise.all(
      [
        [cZ, a.id, 300],
        [cA, a.id, 100],
        [cZ, b.id, 200],
        [cA, b.id, 500],
        [cZ, admin2.id, 400],
      ].map(async ([customerId, userId, amount], i) => {
        const login2 = admin; // las ventas las crea el administrador y se reasigna el vendedor por SQL
        const r = await request(app.getHttpServer())
          .post('/transactions/sale')
          .set('Authorization', `Bearer ${login2}`)
          .send({ customerId, amount, paymentTerms: [{ dueDate: new Date(Date.now() + (i + 1) * 86_400_000).toISOString(), amount, paymentMethod: 'CASH' }] })
          .expect(201);
        await ds.query('UPDATE transactions SET "userId" = $1 WHERE id = $2', [userId, r.body.data.id]);
      }),
    );
    expect(res).toHaveLength(5);
  });

  afterAll(async () => {
    await app.close();
  });

  it('sin paginación devuelve todos los compromisos, como antes', async () => {
    const res = (await get(admin, '/transactions/pending-payments-summary').expect(200)).body;
    expect(res.data).toHaveLength(5);
    expect(res.total).toBeUndefined();
  });

  it('con página devuelve el total de filas y el monto pendiente de todas las páginas', async () => {
    const res = (await get(admin, '/transactions/pending-payments-summary?page=2&limit=2&sortField=totalPending&sort=asc').expect(200)).body;
    expect(res).toMatchObject({ total: 5, totalPending: 1500, page: 2, limit: 2 });
    expect(res.data.map((r: { totalPending: number }) => r.totalPending)).toEqual([300, 400]);
  });

  it('ordena por cliente y por vendedor con los mismos nombres que muestra la tabla', async () => {
    const byCustomer = (await get(admin, '/transactions/pending-payments-summary?limit=10&sortField=customerName&sort=asc').expect(200)).body;
    expect(byCustomer.data.map((r: { customerName: string }) => r.customerName)).toEqual(['Agro Ltda', 'Agro Ltda', 'Zoe Zapata', 'Zoe Zapata', 'Zoe Zapata']);
    const bySeller = (await get(admin, '/transactions/pending-payments-summary?limit=10&sortField=sellerName&sort=desc').expect(200)).body;
    // Estos vendedores no tienen persona asociada: la tabla muestra "Sin vendedor" y ordenar por eso no debe fallar.
    expect(bySeller.data.every((r: { sellerName: string }) => r.sellerName === 'Sin vendedor')).toBe(true);
    expect(bySeller.total).toBe(5);
  });

  it('el vendedor solo ve lo suyo, también en el total y el monto pendiente', async () => {
    const res = (await get(sellerA, '/transactions/pending-payments-summary?limit=10').expect(200)).body;
    expect(res).toMatchObject({ total: 2, totalPending: 400 });
    const all = (await get(sellerA, '/transactions/pending-payments-summary').expect(200)).body;
    expect(all.data).toHaveLength(2);
    expect(sellerAUserId).toBeTruthy();
  });

  it('limita el tamaño de página y tolera valores inválidos', async () => {
    expect((await get(admin, '/transactions/pending-payments-summary?limit=100000').expect(200)).body.limit).toBe(100);
    expect((await get(admin, '/transactions/pending-payments-summary?page=abc&limit=xyz').expect(200)).body).toMatchObject({ page: 1, limit: 25 });
  });
});
