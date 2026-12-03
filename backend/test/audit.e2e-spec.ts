/// <reference types="jest" />
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { User, UserRole } from '../src/modules/user/domain/user.entity';
import { AuditLog } from '../src/modules/audit/domain/audit-log.entity';
import { AuditLogs1796400000000 } from '../src/database/migrations/1796400000000-AuditLogs';

/** Auditoría: accesos, dinero y usuarios se registran; solo el administrador consulta; nada se modifica. */
const describeIfDb = process.env.TEST_DB_HOST ? describe : describe.skip;

describeIfDb('Auditoría', () => {
  let app: INestApplication;
  let ds: DataSource;
  let admin: string;
  let seller: string;
  let adminId: string;
  const http = () => request(app.getHttpServer());
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
  const logs = (where: { action?: string } = {}) => ds.getRepository(AuditLog).find({ where, order: { createdAt: 'ASC' } });

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    ds = app.get(DataSource);
    if (!/test/i.test(ds.options.database as string)) throw new Error(`Refusing to reset non-test database "${ds.options.database}"`);
    await ds.dropDatabase();
    await ds.synchronize();
    // La tabla de auditoría se crea con la migración real, para probar también sus triggers.
    await ds.query('DROP TABLE "audit_logs"');
    await ds.query('DROP FUNCTION IF EXISTS "audit_logs_append_only"() CASCADE');
    const qr = ds.createQueryRunner();
    await new AuditLogs1796400000000().up(qr);
    await qr.release();

    const users = ds.getRepository(User);
    adminId = (await users.save(users.create({ userName: 'au-admin', mail: 'au@test.local', pass: 'admin-pass', rol: UserRole.ADMIN }))).id;
    await users.save(users.create({ userName: 'au-seller', mail: 'aus@test.local', pass: 'seller-pass', rol: UserRole.SELLER }));
    admin = (await http().post('/auth/login').send({ userName: 'au-admin', pass: 'admin-pass' }).expect(201)).body.access_token;
    seller = (await http().post('/auth/login').send({ userName: 'au-seller', pass: 'seller-pass' }).expect(201)).body.access_token;
  });

  afterAll(async () => {
    await app.close();
  });

  it('registra el inicio de sesión y los intentos fallidos, sin guardar contraseñas', async () => {
    await http().post('/auth/login').send({ userName: 'au-admin', pass: 'incorrecta-123' }).expect(401);
    await http().post('/auth/login').send({ userName: 'no-existe', pass: 'incorrecta-123' }).expect(401);
    const all = await logs();
    expect(all.filter((l) => l.action === 'auth.login').length).toBeGreaterThanOrEqual(2);
    const wrong = all.find((l) => l.action === 'auth.login_failed' && l.actorId === adminId);
    expect(wrong?.details).toEqual({ reason: 'wrong_password' });
    expect(all.find((l) => l.action === 'auth.login_failed' && l.actorName === 'no-existe')).toBeDefined();
    expect(JSON.stringify(all)).not.toMatch(/incorrecta-123|admin-pass|seller-pass/);
  });

  it('registra venta, cobro, anulación y nota de crédito con quién, qué y sobre qué', async () => {
    const customerId = (await http().post('/customers').set(auth(admin)).send({ firstName: 'Cliente', lastName: 'Audit', creditLimit: 100000 }).expect(201)).body.id;
    const sale = await http()
      .post('/transactions/sale')
      .set(auth(admin))
      .send({ customerId, amount: 1000, paymentTerms: [{ dueDate: new Date(Date.now() + 864e5).toISOString(), amount: 1000, paymentMethod: 'CASH' }] })
      .expect(201);
    const saleId = sale.body.data.id as string;
    const commitmentId = (await http().get(`/transactions/customer/${customerId}/pending-debts`).set(auth(admin)).expect(200)).body.data[0].id;
    const payment = await http().post('/transactions/payment').set(auth(admin)).send({ debtCommitmentId: commitmentId, amount: 400, paymentMethod: 'CASH', reference: 'REF-1' }).expect(201);
    await http().post('/transactions/credit-note').set(auth(admin)).send({ originalTransactionId: saleId, amount: 100, reason: 'devolución' }).expect(201);
    await http().post('/transactions/void').set(auth(admin)).send({ transactionId: payment.body.data.id, reason: 'error de digitación' }).expect(201);

    const saleLog = (await logs({ action: 'sale.create' }))[0];
    expect(saleLog).toMatchObject({ actorId: adminId, actorName: 'au-admin', actorRole: 'ADMIN', entityType: 'Transaction', entityId: saleId });
    expect(saleLog.details).toMatchObject({ customerId, amount: 1000 });
    const payLog = (await logs({ action: 'payment.create' }))[0];
    expect(payLog.entityId).toBe(payment.body.data.id);
    expect(payLog.details).toMatchObject({ amount: 400, paymentMethod: 'CASH', reference: 'REF-1' });
    expect((await logs({ action: 'credit_note.create' }))[0].details).toMatchObject({ originalTransactionId: saleId, amount: 100 });
    expect((await logs({ action: 'transaction.void' }))[0].details).toMatchObject({ reason: 'error de digitación' });
  });

  it('una operación rechazada no deja registro de éxito', async () => {
    const before = (await logs({ action: 'payment.create' })).length;
    await http().post('/transactions/payment').set(auth(admin)).send({ debtCommitmentId: '00000000-0000-4000-8000-000000000000', amount: 10, paymentMethod: 'CASH' }).expect((r) => expect(r.status).toBeGreaterThanOrEqual(400));
    expect((await logs({ action: 'payment.create' })).length).toBe(before);
  });

  it('registra altas de usuarios sin la contraseña', async () => {
    const created = await http().post('/users').set(auth(admin)).send({ userName: 'au-nuevo', mail: 'nuevo@test.local', pass: 'clave-secreta-9', rol: 'SELLER', person: { firstName: 'Nuevo', lastName: 'Usuario' } }).expect(201);
    const log = (await logs({ action: 'user.create' }))[0];
    expect(log.entityId).toBe(created.body.id);
    expect(log.details).toEqual({ userName: 'au-nuevo', mail: 'nuevo@test.local', rol: 'SELLER' });
    expect(JSON.stringify(log)).not.toContain('clave-secreta-9');
  });

  it('el cambio de contraseña y el cierre de sesión quedan registrados', async () => {
    const t = (await http().post('/auth/login').send({ userName: 'au-seller', pass: 'seller-pass' }).expect(201)).body;
    await http().post('/auth/logout').send({ refresh_token: t.refresh_token }).expect(201);
    expect((await logs({ action: 'auth.logout' })).length).toBe(1);
    await http().post('/auth/change-password').set(auth(t.access_token)).send({ currentPassword: 'seller-pass', newPassword: 'seller-pass-2', confirmPassword: 'seller-pass-2' }).expect(201);
    expect((await logs({ action: 'auth.password_change' })).length).toBe(1);
  });

  describe('consulta', () => {
    it('el administrador lista con filtros y paginación', async () => {
      const page1 = await http().get('/audit?limit=3').set(auth(admin)).expect(200);
      expect(page1.body.data).toHaveLength(3);
      expect(page1.body.total).toBeGreaterThan(8);
      expect(new Date(page1.body.data[0].createdAt).getTime()).toBeGreaterThanOrEqual(new Date(page1.body.data[1].createdAt).getTime());
      const page2 = await http().get('/audit?limit=3&page=2').set(auth(admin)).expect(200);
      expect(page2.body.data.map((l: AuditLog) => l.id)).not.toEqual(expect.arrayContaining(page1.body.data.map((l: AuditLog) => l.id)));

      const sales = await http().get('/audit?action=sale').set(auth(admin)).expect(200);
      expect(sales.body.data.every((l: AuditLog) => l.action.startsWith('sale'))).toBe(true);
      const byEntity = await http().get(`/audit?entityType=Transaction&entityId=${(await logs({ action: 'sale.create' }))[0].entityId}`).set(auth(admin)).expect(200);
      expect(byEntity.body.total).toBeGreaterThanOrEqual(1);
      const byActor = await http().get(`/audit?actorId=${adminId}&action=auth.login_failed`).set(auth(admin)).expect(200);
      expect(byActor.body.total).toBe(1);
      const future = await http().get(`/audit?from=${new Date(Date.now() + 864e5).toISOString()}`).set(auth(admin)).expect(200);
      expect(future.body.total).toBe(0);
    });

    it('el tope de límite se respeta', async () => {
      const res = await http().get('/audit?limit=100000').set(auth(admin)).expect(200);
      expect(res.body.limit).toBe(100);
    });

    it('un vendedor no puede consultar la auditoría', async () => {
      await http().get('/audit').set(auth(seller)).expect(403);
      await http().get('/audit').expect(401);
    });
  });

  describe('solo agregar', () => {
    it('la base rechaza modificar, borrar o vaciar el historial', async () => {
      const repo = ds.getRepository(AuditLog);
      const row = (await repo.find({ take: 1 }))[0];
      await expect(repo.update(row.id, { action: 'x' })).rejects.toThrow(/solo agregar/);
      await expect(repo.delete(row.id)).rejects.toThrow(/solo agregar/);
      await expect(ds.query('TRUNCATE "audit_logs"')).rejects.toThrow(/solo agregar/);
      expect(await repo.count()).toBeGreaterThan(0);
    });
  });
});
