/// <reference types="jest" />
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

import { AppModule } from '../src/app.module';
import { User, UserRole } from '../src/modules/user/domain/user.entity';
import { Person } from '../src/modules/person/domain/person.entity';
import { Customer } from '../src/modules/customer/domain/customer.entity';
import { Transaction } from '../src/modules/transaction/domain/transaction.entity';
import { TransactionType, TransactionStatus } from '../src/shared/enums/transaction.enums';

/**
 * Listados de ventas y notas de venta: búsqueda, filtros por columna, orden y paginación.
 * Los resultados esperados (test/fixtures/transaction-lists.json) se grabaron con la
 * implementación anterior, que filtraba en memoria, para comprobar que la versión en SQL
 * devuelve exactamente lo mismo. Para regrabarlos: RECORD_LISTS=1.
 * Solo corre si TEST_DB_HOST está definido y la base contiene "test" en el nombre.
 */
const describeIfDb = process.env.TEST_DB_HOST ? describe : describe.skip;
const FIXTURE = join(__dirname, 'fixtures', 'transaction-lists.json');
const RECORD = !!process.env.RECORD_LISTS;

type Q = { name: string; as?: 'admin' | 'sellerA'; path: 'sales' | 'sale-orders'; qs: string };

const enc = encodeURIComponent;
const QUERIES: Q[] = [];
for (const path of ['sales', 'sale-orders'] as const) {
  const add = (name: string, qs: string, as: Q['as'] = 'admin') => QUERIES.push({ name: `${path}:${name}`, path, qs, as });
  add('default', '');
  add('page2-limit4', 'page=2&limit=4');
  add('page-beyond', 'page=99&limit=4');
  add('limit-cap', 'limit=100000');
  add('bad-page', 'page=abc&limit=-1');
  for (const f of ['documentNumber', 'amount', 'customerName', 'sellerName', 'createdAt', 'netAmount', 'taxAmount', 'itemsCount', 'status', 'invoiceFolio']) {
    add(`sort-${f}-asc`, `sortField=${f}&sort=asc&limit=100`);
    add(`sort-${f}-desc`, `sortField=${f}&sort=desc&limit=100`);
  }
  add('sort-unknown', 'sortField=nope&sort=asc&limit=100');
  add('filter-customer', `filters=${enc('customerName-juan')}&limit=100`);
  add('filter-customer-accent-case', `filters=${enc('customerName-LOTA')}&limit=100`);
  add('filter-seller', `filters=${enc('sellerName-carlos')}&limit=100`);
  add('filter-seller-username', `filters=${enc('sellerName-sin-persona')}&limit=100`);
  add('filter-status-code', `filters=${enc('status-PAID')}&limit=100`);
  add('filter-status-label', `filters=${enc('status-Pagada')}&limit=100`);
  add('filter-status-label-partial', `filters=${enc('status-pend')}&limit=100`);
  add('filter-amount', `filters=${enc('amount-5')}&limit=100`);
  add('filter-document', `filters=${enc('documentNumber-0000')}&limit=100`);
  add('filter-folio', `filters=${enc('invoiceFolio-F-1')}&limit=100`);
  add('filter-net', `filters=${enc('netAmount-1')}&limit=100`);
  add('filter-items', `filters=${enc('itemsCount-2')}&limit=100`);
  add('filter-unknown-column', `filters=${enc('nope-x')}&limit=100`);
  add('filter-combined', `filters=${enc('customerName-juan')},${enc('status-Pagada')}&limit=100`);
  add('filter-and-sort-and-page', `filters=${enc('status-pend')}&sortField=amount&sort=desc&page=2&limit=3`);
  add('search-name', 'search=ana&limit=100');
  add('search-seller', 'search=carlos&limit=100');
  add('search-document', 'search=0000&limit=100');
  add('search-folio', 'search=f-2&limit=100');
  add('search-notes', `search=${enc('urgente')}&limit=100`);
  add('search-with-spaces', `search=${enc('  juan  ')}&limit=100`);
  add('search-percent', `search=${enc('50%')}&limit=100`);
  add('search-none', 'search=zzzz&limit=100');
  add('search-and-filter', `search=0000&filters=${enc('status-Pagada')}&limit=100`);
  add('as-seller-default', '', 'sellerA');
  add('as-seller-sorted', 'sortField=amount&sort=desc&limit=100', 'sellerA');
}
QUERIES.push({ name: 'sales:admin-filters-by-user', path: 'sales', qs: 'userId=__SELLER_B__&limit=100', as: 'admin' });
QUERIES.push({ name: 'sales:seller-cannot-override-user', path: 'sales', qs: 'userId=__SELLER_B__&limit=100', as: 'sellerA' });

describeIfDb('Listados de ventas y notas de venta (búsqueda, filtros, orden, paginación)', () => {
  let app: INestApplication;
  let ds: DataSource;
  const tokens: Record<string, string> = {};
  let sellerBId: string;
  const recorded: Record<string, unknown> = {};
  const expected: Record<string, { total: number; docs: string[] }> = RECORD ? {} : JSON.parse(readFileSync(FIXTURE, 'utf8'));

  async function login(userName: string, pass: string) {
    return (await request(app.getHttpServer()).post('/auth/login').send({ userName, pass }).expect(201)).body.access_token as string;
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    ds = app.get(DataSource);
    if (!/test/i.test(ds.options.database as string)) throw new Error(`Refusing to reset non-test database "${ds.options.database}"`);
    await ds.dropDatabase();
    await ds.synchronize();

    const persons = ds.getRepository(Person);
    const users = ds.getRepository(User);
    const customers = ds.getRepository(Customer);
    const person = (p: Partial<Person>) => persons.save(persons.create(p as Person));
    const customer = async (p: Partial<Person>) => (await customers.save(customers.create({ id: (await person(p)).id } as Customer))).id;

    const c1 = await customer({ firstName: 'Juan', lastName: 'Pérez' });
    const c2 = await customer({ firstName: 'Ana', lastName: 'Soto', businessName: 'Comercial Lota SpA' });
    const c3 = await customer({ firstName: 'Marta' });

    await users.save(users.create({ userName: 'list-admin', mail: 'la@test.local', pass: 'admin-pass', rol: UserRole.ADMIN }));
    const sellerA = await users.save(
      users.create({ userName: 'list-seller-a', mail: 'lsa@test.local', pass: 'pass-a-1', rol: UserRole.SELLER, person: await person({ firstName: 'Carlos', lastName: 'Díaz' }) }),
    );
    const sellerB = await users.save(
      users.create({ userName: 'list-seller-b', mail: 'lsb@test.local', pass: 'pass-b-1', rol: UserRole.SELLER, person: await person({ firstName: 'Bea', lastName: 'Rojas', businessName: 'Bea Distribuciones' }) }),
    );
    const sellerC = await users.save(users.create({ userName: 'vend-sin-persona', mail: 'lsc@test.local', pass: 'pass-c-1', rol: UserRole.SELLER }));
    sellerBId = sellerB.id;
    tokens.admin = await login('list-admin', 'admin-pass');
    tokens.sellerA = await login('list-seller-a', 'pass-a-1');

    const repo = ds.getRepository(Transaction);
    const customersList = [c1, c2, c3];
    const sellersList = [sellerA.id, sellerB.id, sellerC.id];
    const statuses = [TransactionStatus.PAID, TransactionStatus.PENDING, TransactionStatus.PAID, TransactionStatus.PENDING];
    const metadatas: Array<Transaction['metadata']> = [
      undefined,
      { netAmount: 1000, taxAmount: 190, items: [{ productId: 'p', productName: 'x', quantity: 1, unitPrice: 1000, total: 1000 }] },
      { items: [{ productId: 'p', productName: 'x', quantity: 1, unitPrice: 500, total: 500 }, { productId: 'q', productName: 'y', quantity: 2, unitPrice: 750, total: 1500 }] },
      { notes: 'Entrega urgente a bodega', items: [] },
      { notes: 'Descuento 50% acordado' },
    ];
    let n = 0;
    for (const type of [TransactionType.SALE, TransactionType.SALE_ORDER]) {
      for (let i = 0; i < 10; i++) {
        n++;
        const saved = await repo.save(
          repo.create({
            documentNumber: `${type === TransactionType.SALE ? 'VTA' : 'NV'}-${String(i + 1).padStart(6, '0')}`,
            type,
            status: statuses[i % statuses.length],
            customerId: customersList[i % 3],
            userId: sellersList[i % 3],
            amount: 1000 + ((i * 7919) % 9000) + (i % 2 ? 50 : 0),
            invoiceFolio: type === TransactionType.SALE && i % 4 !== 3 ? `F-${i + 1}` : undefined,
            metadata: metadatas[i % metadatas.length],
          } as Transaction),
        );
        await ds.query('UPDATE transactions SET "createdAt" = $1 WHERE id = $2', [new Date(Date.UTC(2026, 10, 1 + ((i * 5) % 28), 12, i)), saved.id]);
      }
    }
    expect(n).toBe(20);
  });

  afterAll(async () => {
    if (RECORD) {
      mkdirSync(join(__dirname, 'fixtures'), { recursive: true });
      writeFileSync(FIXTURE, JSON.stringify(recorded, null, 1));
    }
    await app.close();
  });

  for (const q of QUERIES) {
    it(q.name, async () => {
      const qs = q.qs.replace('__SELLER_B__', sellerBId);
      const res = await request(app.getHttpServer())
        .get(`/transactions/${q.path}${qs ? `?${qs}` : ''}`)
        .set('Authorization', `Bearer ${tokens[q.as ?? 'admin']}`)
        .expect(200);
      const got = { total: res.body.total as number, docs: (res.body.data as Array<{ documentNumber: string }>).map((r) => r.documentNumber) };
      if (RECORD) {
        recorded[q.name] = got;
        return;
      }
      expect(got).toEqual(expected[q.name]);
    });
  }

  it('devuelve los mismos campos de cada fila que antes', async () => {
    const res = await request(app.getHttpServer()).get('/transactions/sales?limit=100&sortField=documentNumber&sort=asc').set('Authorization', `Bearer ${tokens.admin}`).expect(200);
    const row = res.body.data.find((r: { documentNumber: string }) => r.documentNumber === 'VTA-000003');
    expect(Object.keys(row).sort()).toEqual(
      ['amount', 'attachedMedia', 'createdAt', 'customer', 'customerName', 'documentNumber', 'id', 'invoiceFolio', 'itemsCount', 'mediaCount', 'metadata', 'netAmount', 'saleOrderDocumentNumber', 'seller', 'sellerName', 'status', 'taxAmount'].sort(),
    );
    expect(row).toMatchObject({ itemsCount: 2, netAmount: 2000, taxAmount: expect.any(Number) });
  });
});

describeIfDb('Listado de ventas por rango de fechas', () => {
  let app: INestApplication;
  let token: string;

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
    const admin = await users.save(users.create({ userName: 'range-admin', mail: 'ra@test.local', pass: 'admin-pass', rol: UserRole.ADMIN }));
    token = (await request(app.getHttpServer()).post('/auth/login').send({ userName: 'range-admin', pass: 'admin-pass' }).expect(201)).body.access_token;
    const persons = ds.getRepository(Person);
    const person = await persons.save(persons.create({ firstName: 'Rango' } as Person));
    const customerId = (await ds.getRepository(Customer).save(ds.getRepository(Customer).create({ id: person.id } as Customer))).id;
    const repo = ds.getRepository(Transaction);
    for (const [i, day] of [1, 10, 20].entries()) {
      const saved = await repo.save(repo.create({ documentNumber: `R-${i + 1}`, type: TransactionType.SALE, customerId, userId: admin.id, amount: 100 } as Transaction));
      await ds.query('UPDATE transactions SET "createdAt" = $1 WHERE id = $2', [new Date(Date.UTC(2026, 10, day, 12)), saved.id]);
    }
  });

  afterAll(async () => {
    await app.close();
  });

  const docs = async (qs: string) => {
    const res = await request(app.getHttpServer()).get(`/transactions/sales?${qs}`).set('Authorization', `Bearer ${token}`).expect(200);
    return { total: res.body.total, docs: res.body.data.map((r: { documentNumber: string }) => r.documentNumber) };
  };

  it('filtra por desde, hasta y ambos', async () => {
    expect(await docs('from=2026-11-05T00:00:00.000Z')).toEqual({ total: 2, docs: ['R-3', 'R-2'] });
    expect(await docs('to=2026-11-15T00:00:00.000Z')).toEqual({ total: 2, docs: ['R-2', 'R-1'] });
    expect(await docs('from=2026-11-05T00:00:00.000Z&to=2026-11-15T00:00:00.000Z')).toEqual({ total: 1, docs: ['R-2'] });
  });

  it('ignora una fecha inválida en vez de fallar', async () => {
    expect((await docs('from=no-es-fecha')).total).toBe(3);
  });
});
