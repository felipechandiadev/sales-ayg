/// <reference types="jest" />
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { User, UserRole } from '../src/modules/user/domain/user.entity';
import { Seller } from '../src/modules/seller/domain/seller.entity';
import { Notification } from '../src/modules/notification/domain/notification.entity';
import { Media } from '../src/modules/media/domain/media.entity';

/**
 * Authorization tests. They run against PostgreSQL (see test/setup.ts) and are
 * skipped when TEST_DB_HOST is not set.
 */
const describeIfDb = process.env.TEST_DB_HOST ? describe : describe.skip;

// Routes that must be reachable without a token. Keep this list short and explicit.
const PUBLIC_ROUTES = new Set([
  'POST /auth/login',
  'POST /auth/refresh',
  'POST /auth/logout',
  'GET /media/health',
  'GET /media/health/check',
  'GET /regions',
  'GET /regions/:regionKey/communes',
]);

const DUMMY_UUID = '00000000-0000-4000-8000-000000000000';

/** Lists every method + path Express has registered for the Nest controllers. */
function listRoutes(app: INestApplication): Array<{ method: string; path: string }> {
  const express = app.getHttpAdapter().getInstance();
  const stack: any[] = express._router?.stack ?? [];
  const routes: Array<{ method: string; path: string }> = [];
  for (const layer of stack) {
    if (!layer.route) continue;
    for (const method of Object.keys(layer.route.methods)) {
      routes.push({ method: method.toUpperCase(), path: layer.route.path });
    }
  }
  return routes;
}

describeIfDb('Authorization', () => {
  let app: INestApplication;
  let adminToken: string;
  let sellerAToken: string;
  let sellerBToken: string;
  let sellerAId: string; // Seller.id of seller A
  let sellerBId: string;
  let customerOfA: string;
  let customerOfB: string;
  let notificationOfB: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    // Start from an empty schema, as the other e2e suite does.
    const ds = app.get(DataSource);
    if (!/test/i.test(ds.options.database as string)) {
      throw new Error(`Refusing to reset non-test database "${ds.options.database}"`);
    }
    await ds.dropDatabase();
    await ds.synchronize();

    const users = ds.getRepository(User);
    const sellers = ds.getRepository(Seller);
    await users.save(users.create({ userName: 'az-admin', mail: 'az-admin@test.local', pass: 'az-admin-pass', rol: UserRole.ADMIN }));
    const userA = await users.save(users.create({ userName: 'az-seller-a', mail: 'a@test.local', pass: 'pass-a', rol: UserRole.SELLER }));
    const userB = await users.save(users.create({ userName: 'az-seller-b', mail: 'b@test.local', pass: 'pass-b', rol: UserRole.SELLER }));
    sellerAId = (await sellers.save(sellers.create({ user: userA }))).id;
    sellerBId = (await sellers.save(sellers.create({ user: userB }))).id;

    adminToken = await login('az-admin', 'az-admin-pass');
    sellerAToken = await login('az-seller-a', 'pass-a');
    sellerBToken = await login('az-seller-b', 'pass-b');

    // One customer assigned to each seller, created through the API as ADMIN.
    customerOfA = (
      await request(app.getHttpServer())
        .post('/customers')
        .set(auth(adminToken))
        .send({ firstName: 'Cliente', lastName: 'A', creditLimit: 500, assignedSellerId: sellerAId })
        .expect(201)
    ).body.id;
    const notifications = ds.getRepository(Notification);
    notificationOfB = (
      await notifications.save(
        notifications.create({
          user: userB,
          type: 'TEST',
          title: 'Para B',
          message: 'Solo para el vendedor B',
          channels: { web: true, mobile: false, email: false },
        }),
      )
    ).id;
    customerOfB = (
      await request(app.getHttpServer())
        .post('/customers')
        .set(auth(adminToken))
        .send({ firstName: 'Cliente', lastName: 'B', creditLimit: 500, assignedSellerId: sellerBId })
        .expect(201)
    ).body.id;
  });

  afterAll(async () => {
    await app.close();
  });

  function auth(token: string) {
    return { Authorization: `Bearer ${token}` };
  }

  async function login(userName: string, pass: string): Promise<string> {
    const res = await request(app.getHttpServer()).post('/auth/login').send({ userName, pass }).expect(201);
    return res.body.access_token;
  }

  describe('default-deny', () => {
    it('every registered route requires a token unless it is explicitly public', async () => {
      const routes = listRoutes(app);
      expect(routes.length).toBeGreaterThan(50);

      const unprotected: string[] = [];
      for (const { method, path } of routes) {
        const key = `${method} ${path}`;
        if (PUBLIC_ROUTES.has(key)) continue;

        const url = path.replace(/:[A-Za-z]+/g, DUMMY_UUID);
        const res = await (request(app.getHttpServer()) as any)[method.toLowerCase()](url);
        if (res.status !== 401) unprotected.push(`${key} -> ${res.status}`);
      }

      expect(unprotected).toEqual([]);
    });

    it('public routes stay reachable without a token', async () => {
      await request(app.getHttpServer()).get('/media/health').expect(200);
      await request(app.getHttpServer()).get('/regions').expect(200);
    });
  });

  describe('roles', () => {
    it('a seller cannot list users, accounting or void transactions', async () => {
      await request(app.getHttpServer()).get('/users').set(auth(sellerAToken)).expect(403);
      await request(app.getHttpServer()).get('/accounting/accounts').set(auth(sellerAToken)).expect(403);
      await request(app.getHttpServer()).post('/transactions/void').set(auth(sellerAToken)).send({}).expect(403);
    });

    it('a seller cannot list all transactions', async () => {
      await request(app.getHttpServer()).get('/transactions').set(auth(sellerAToken)).expect(403);
    });

    it('an admin still reaches admin-only routes', async () => {
      await request(app.getHttpServer()).get('/users').set(auth(adminToken)).expect(200);
    });
  });

  describe('seller data scope', () => {
    it('a seller sees only their own customers in the list', async () => {
      const res = await request(app.getHttpServer()).get('/customers').set(auth(sellerAToken)).expect(200);
      const ids = (res.body.data ?? res.body).map((c: { id: string }) => c.id);
      expect(ids).toContain(customerOfA);
      expect(ids).not.toContain(customerOfB);
    });

    it('a seller gets 404 for another seller\'s customer', async () => {
      await request(app.getHttpServer()).get(`/customers/${customerOfB}`).set(auth(sellerAToken)).expect(404);
      await request(app.getHttpServer()).get(`/customers/${customerOfB}/statement`).set(auth(sellerAToken)).expect(404);
      await request(app.getHttpServer())
        .patch(`/customers/${customerOfB}`)
        .set(auth(sellerAToken))
        .send({ creditLimit: 1 })
        .expect(404);
    });

    it('a seller can read their own customer', async () => {
      await request(app.getHttpServer()).get(`/customers/${customerOfA}`).set(auth(sellerAToken)).expect(200);
    });

    it('a seller cannot choose another seller through the sellerId query', async () => {
      const res = await request(app.getHttpServer())
        .get(`/customers?sellerId=${sellerBId}`)
        .set(auth(sellerAToken))
        .expect(200);
      const ids = (res.body.data ?? res.body).map((c: { id: string }) => c.id);
      expect(ids).not.toContain(customerOfB);
    });

    it('a seller can read only their own seller profile', async () => {
      await request(app.getHttpServer()).get(`/sellers/${sellerAId}`).set(auth(sellerAToken)).expect(200);
      await request(app.getHttpServer()).get(`/sellers/${sellerBId}`).set(auth(sellerAToken)).expect(403);
    });

    it('pending debts list only the requested customer\'s debts', async () => {
      await request(app.getHttpServer())
        .post('/transactions/sale')
        .set(auth(adminToken))
        .send({
          customerId: customerOfA,
          amount: 119,
          paymentTerms: [{ dueDate: new Date().toISOString(), amount: 119, paymentMethod: 'CASH' }],
          metadata: { netAmount: 100, taxAmount: 19 },
        })
        .expect(201);
      const res = await request(app.getHttpServer())
        .get(`/transactions/customer/${customerOfA}/pending-debts`)
        .set(auth(sellerAToken))
        .expect(200);
      const debts = res.body.data ?? res.body;
      expect(debts.length).toBeGreaterThan(0);
      expect(debts.every((d: any) => d.transaction?.customerId === customerOfA)).toBe(true);
    });

    it('a seller\'s new customer is assigned to that seller, whatever assignedSellerId was sent', async () => {
      const created = await request(app.getHttpServer())
        .post('/customers')
        .set(auth(sellerAToken))
        .send({ firstName: 'Nuevo', lastName: 'Cliente', assignedSellerId: sellerBId })
        .expect(201);
      // Owned by A: visible to A, invisible to B.
      await request(app.getHttpServer()).get(`/customers/${created.body.id}`).set(auth(sellerAToken)).expect(200);
      await request(app.getHttpServer()).get(`/customers/${created.body.id}`).set(auth(sellerBToken)).expect(404);
    });

    it('a seller cannot set a credit limit when creating a customer', async () => {
      await request(app.getHttpServer())
        .post('/customers')
        .set(auth(sellerAToken))
        .send({ firstName: 'Con', lastName: 'Credito', creditLimit: 5_000_000 })
        .expect(403);
    });

    it('a seller cannot change credit limit, payment term or owner of their customer; an admin can', async () => {
      for (const body of [{ creditLimit: 9_999_999 }, { paymentTermsDays: 365 }, { assignedSellerId: sellerBId }]) {
        await request(app.getHttpServer())
          .patch(`/customers/${customerOfA}`)
          .set(auth(sellerAToken))
          .send(body)
          .expect(403);
      }
      await request(app.getHttpServer())
        .patch(`/customers/${customerOfA}`)
        .set(auth(adminToken))
        .send({ creditLimit: 123_456, paymentTermsDays: 45 })
        .expect(200);
    });

    it('a seller cannot read a sale recorded by another user', async () => {
      const sale = await request(app.getHttpServer())
        .post('/transactions/sale')
        .set(auth(adminToken))
        .send({
          customerId: customerOfB,
          amount: 119,
          paymentTerms: [{ dueDate: new Date().toISOString(), amount: 119, paymentMethod: 'CASH' }],
          metadata: { netAmount: 100, taxAmount: 19 },
        })
        .expect(201);
      const saleId = sale.body.data.id;
      // Recorded by the admin, so seller A must not see it.
      await request(app.getHttpServer()).get(`/transactions/${saleId}`).set(auth(sellerAToken)).expect(404);
      await request(app.getHttpServer()).get(`/transactions/${saleId}`).set(auth(adminToken)).expect(200);
    });
  });

  describe('sale orders belong to their creator', () => {
    let saleOrderOfB: string;

    beforeAll(async () => {
      const res = await request(app.getHttpServer())
        .post('/transactions/sale-order')
        .set(auth(sellerBToken))
        .send({ customerId: customerOfB, amount: 119, metadata: { netAmount: 100, taxAmount: 19 } })
        .expect(201);
      saleOrderOfB = res.body.data?.id ?? res.body.id;
    });

    it('a seller cannot convert another seller\'s sale order', async () => {
      await request(app.getHttpServer())
        .post(`/transactions/sale-orders/${saleOrderOfB}/convert-to-sale`)
        .set(auth(sellerAToken))
        .send({
          saleOrderId: saleOrderOfB,
          invoiceFolio: 'AJENO-1',
          paymentTerms: [{ dueDate: new Date().toISOString(), amount: 119, paymentMethod: 'CASH' }],
        })
        .expect(404);
    });

    it('a seller cannot attach or list media on another seller\'s sale order', async () => {
      await request(app.getHttpServer())
        .get(`/transactions/sale-orders/${saleOrderOfB}/media`)
        .set(auth(sellerAToken))
        .expect(404);
      await request(app.getHttpServer())
        .post(`/transactions/sale-orders/${saleOrderOfB}/media`)
        .set(auth(sellerAToken))
        .send({ saleOrderId: saleOrderOfB, mediaId: DUMMY_UUID })
        .expect(404);
    });

    it('the creator can read their own sale order media list', async () => {
      await request(app.getHttpServer())
        .get(`/transactions/sale-orders/${saleOrderOfB}/media`)
        .set(auth(sellerBToken))
        .expect(200);
    });
  });

  describe('media follows the attached entity', () => {
    let saleOrderId: string;
    let mediaOfSaleOrder: string;

    beforeAll(async () => {
      const order = await request(app.getHttpServer())
        .post('/transactions/sale-order')
        .set(auth(sellerBToken))
        .send({ customerId: customerOfB, amount: 119, metadata: { netAmount: 100, taxAmount: 19 } })
        .expect(201);
      saleOrderId = order.body.data.id;

      const media = app.get(DataSource).getRepository(Media);
      mediaOfSaleOrder = (
        await media.save(
          media.create({
            originalName: 'comprobante.pdf',
            fileName: 'comprobante.pdf',
            mimeType: 'application/pdf',
            size: 10,
            storageType: 'LOCAL',
            entityType: 'sale_order',
            entityId: saleOrderId,
          }),
        )
      ).id;
    });

    it('only the note creator (and ADMIN) can read a note\'s file', async () => {
      await request(app.getHttpServer()).get(`/media/file/${mediaOfSaleOrder}`).set(auth(sellerAToken)).expect(404);
      await request(app.getHttpServer()).get(`/media/download/${mediaOfSaleOrder}`).set(auth(sellerAToken)).expect(404);
      await request(app.getHttpServer()).get(`/media/sale_order/${saleOrderId}`).set(auth(sellerAToken)).expect(404);

      await request(app.getHttpServer()).get(`/media/file/${mediaOfSaleOrder}`).set(auth(sellerBToken)).expect(200);
      await request(app.getHttpServer()).get(`/media/sale_order/${saleOrderId}`).set(auth(sellerBToken)).expect(200);
      await request(app.getHttpServer()).get(`/media/file/${mediaOfSaleOrder}`).set(auth(adminToken)).expect(200);
    });

    it('the sale-order PDF follows the same ownership as the note', async () => {
      const own = await request(app.getHttpServer()).get(`/transactions/${saleOrderId}/pdf`).set(auth(sellerBToken)).expect(200);
      expect(own.headers['content-type']).toContain('application/pdf');
      await request(app.getHttpServer()).get(`/transactions/${saleOrderId}/pdf`).set(auth(sellerAToken)).expect(404);
      await request(app.getHttpServer()).get(`/transactions/${saleOrderId}/pdf`).set(auth(adminToken)).expect(200);
    });

    it('product images stay readable to any seller, but only ADMIN can upload them', async () => {
      await request(app.getHttpServer()).get(`/media/product/${DUMMY_UUID}`).set(auth(sellerAToken)).expect(200);
      await request(app.getHttpServer())
        .post('/media/upload')
        .set(auth(sellerAToken))
        .field('entityType', 'product')
        .field('entityId', DUMMY_UUID)
        .expect(404);
    });

    it('a seller cannot attach uploads to another seller\'s note', async () => {
      await request(app.getHttpServer())
        .post('/media/upload')
        .set(auth(sellerAToken))
        .field('entityType', 'sale_order')
        .field('entityId', saleOrderId)
        .expect(404);
    });
  });

  describe('notifications are personal', () => {
    it('a seller cannot read, mark or delete another user\'s notification', async () => {
      await request(app.getHttpServer()).get(`/notifications/${notificationOfB}`).set(auth(sellerAToken)).expect(404);
      await request(app.getHttpServer()).post(`/notifications/${notificationOfB}/read`).set(auth(sellerAToken)).expect(404);
      await request(app.getHttpServer()).delete(`/notifications/${notificationOfB}`).set(auth(sellerAToken)).expect(404);
    });

    it('the owner can read their own notification', async () => {
      await request(app.getHttpServer()).get(`/notifications/${notificationOfB}`).set(auth(sellerBToken)).expect(200);
    });
  });

  describe('passwords', () => {
    it('stores passwords as hashes after the first login', async () => {
      // `pass` es select:false: hay que pedirla de forma explícita para inspeccionarla.
      const row = await app
        .get(DataSource)
        .getRepository(User)
        .findOne({ where: { userName: 'az-admin' }, select: { id: true, pass: true } });
      expect(row?.pass.startsWith('$2')).toBe(true);
      expect(row?.pass).not.toBe('az-admin-pass');
    });

    it('never returns a password or its hash in API responses', async () => {
      const urls = ['/users', '/sellers', `/customers/${customerOfA}`, `/customers/${customerOfA}/statement`];
      for (const url of urls) {
        const res = await request(app.getHttpServer()).get(url).set('Authorization', `Bearer ${adminToken}`).expect(200);
        const body = JSON.stringify(res.body);
        expect({ url, hasPassKey: /"pass"\s*:/.test(body) }).toEqual({ url, hasPassKey: false });
        expect({ url, hasHash: /\$2[aby]\$\d{2}\$/.test(body) }).toEqual({ url, hasHash: false });
      }
    });

    it('creating a user does not echo the password hash', async () => {
      const res = await request(app.getHttpServer())
        .post('/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ userName: 'az-new-admin', pass: 'Another-pass-123', mail: 'new@test.local', rol: UserRole.ADMIN, person: { firstName: 'Nuevo', lastName: 'Admin' } });
      expect([200, 201]).toContain(res.status);
      expect(JSON.stringify(res.body)).not.toMatch(/"pass"|\$2[aby]\$/);
    });

    it('still logs in with the right password and rejects the wrong one', async () => {
      await request(app.getHttpServer()).post('/auth/login').send({ userName: 'az-admin', pass: 'az-admin-pass' }).expect(201);
      await request(app.getHttpServer()).post('/auth/login').send({ userName: 'az-admin', pass: 'wrong-password-123' }).expect(401);
    });
  });

  describe('change password', () => {
    it('a user changes their own password and can log in with the new one', async () => {
      const users = app.get(DataSource).getRepository(User);
      const seller = await users.findOne({ where: { userName: 'az-seller-b' } });
      const token = await login('az-seller-b', 'pass-b');
      await request(app.getHttpServer())
        .post('/auth/change-password')
        .set(auth(token))
        .send({ currentPassword: 'pass-b', newPassword: 'pass-b-new', confirmPassword: 'pass-b-new' })
        .expect(201);
      expect(seller).not.toBeNull();
      await request(app.getHttpServer()).post('/auth/login').send({ userName: 'az-seller-b', pass: 'pass-b-new' }).expect(201);
      await request(app.getHttpServer()).post('/auth/login').send({ userName: 'az-seller-b', pass: 'pass-b' }).expect(401);
    });
  });

  describe('token lifetime', () => {
    it('access tokens expire 15 minutes after issue', async () => {
      const payload = JSON.parse(Buffer.from(adminToken.split('.')[1], 'base64').toString());
      expect(payload.exp - payload.iat).toBe(15 * 60);
    });
  });

  describe('uploads', () => {
    it('rejects a file over the size limit with 413', async () => {
      await request(app.getHttpServer())
        .post('/media/upload')
        .set(auth(adminToken))
        .field('entityType', 'product')
        .field('entityId', DUMMY_UUID)
        .attach('file', Buffer.alloc(16 * 1024 * 1024), { filename: 'grande.png', contentType: 'image/png' })
        .expect(413);
    });

    it('rejects a disallowed MIME type with 400', async () => {
      await request(app.getHttpServer())
        .post('/media/upload')
        .set(auth(adminToken))
        .field('entityType', 'product')
        .field('entityId', DUMMY_UUID)
        .attach('file', Buffer.from('hola'), { filename: 'nota.txt', contentType: 'text/plain' })
        .expect(400);
    });

    it('rejects a file whose content does not match its declared type with 400', async () => {
      await request(app.getHttpServer())
        .post('/media/upload')
        .set(auth(adminToken))
        .field('entityType', 'product')
        .field('entityId', DUMMY_UUID)
        .attach('file', Buffer.from('esto no es un png'), { filename: 'falso.png', contentType: 'image/png' })
        .expect(400);
    });
  });

  describe('login limits per account and per IP', () => {
    it('a different account from the same IP still logs in while one account is throttled', async () => {
      // Dedicated accounts, so no other test's password changes or attempts affect this one.
      const users = app.get(DataSource).getRepository(User);
      await users.save(users.create({ userName: 'az-throttled', mail: 'throttled@test.local', pass: 'throttled-pass', rol: UserRole.SELLER }));
      await users.save(users.create({ userName: 'az-bystander', mail: 'bystander@test.local', pass: 'bystander-pass', rol: UserRole.SELLER }));

      const statuses: number[] = [];
      for (let i = 0; i < 6; i++) {
        statuses.push((await request(app.getHttpServer()).post('/auth/login').send({ userName: 'az-throttled', pass: 'wrong-password-123' })).status);
      }
      expect(statuses).toContain(429);

      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ userName: 'az-bystander', pass: 'bystander-pass' })
        .expect(201);
    });
  });

  describe('login brute-force limit', () => {
    it('answers 429 once the per-minute limit is exhausted', async () => {
      // The setup logins already count toward the limit, so the sequence is
      // checked as a whole: rejected credentials first, then throttled.
      const statuses: number[] = [];
      for (let i = 0; i < 8; i++) {
        const res = await request(app.getHttpServer())
          .post('/auth/login')
          .send({ userName: 'az-seller-a', pass: 'wrong-password' });
        statuses.push(res.status);
      }
      expect(statuses).toContain(429);
      expect(statuses.every((s) => s === 401 || s === 429)).toBe(true);
      expect(statuses.indexOf(429)).toBeGreaterThan(-1);
      expect(statuses.slice(statuses.indexOf(429)).every((s) => s === 429)).toBe(true);
    });
  });
});
