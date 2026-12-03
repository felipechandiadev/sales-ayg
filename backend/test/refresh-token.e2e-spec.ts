/// <reference types="jest" />
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { User, UserRole } from '../src/modules/user/domain/user.entity';
import { RefreshToken } from '../src/modules/auth/domain/refresh-token.entity';

/** Sesión renovable: rotación, reutilización, cierre de sesión, cambio de contraseña y baja. */
const describeIfDb = process.env.TEST_DB_HOST ? describe : describe.skip;

describeIfDb('Refresh token', () => {
  let app: INestApplication;
  let ds: DataSource;
  const http = () => request(app.getHttpServer());

  const login = async (userName: string, pass: string) => (await http().post('/auth/login').send({ userName, pass }).expect(201)).body as { access_token: string; refresh_token: string };
  const refresh = (token: string) => http().post('/auth/refresh').send({ refresh_token: token });

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    ds = app.get(DataSource);
    if (!/test/i.test(ds.options.database as string)) throw new Error(`Refusing to reset non-test database "${ds.options.database}"`);
    await ds.dropDatabase();
    await ds.synchronize();
    const users = ds.getRepository(User);
    for (const [n, p] of [['rt-a', 'pass-a-1'], ['rt-b', 'pass-b-1'], ['rt-c', 'pass-c-1'], ['rt-d', 'pass-d-1']]) {
      await users.save(users.create({ userName: n, mail: `${n}@test.local`, pass: p, rol: UserRole.ADMIN }));
    }
  });

  afterAll(async () => {
    await app.close();
  });

  it('el login entrega access y refresh token, y solo se guarda el hash', async () => {
    const t = await login('rt-a', 'pass-a-1');
    expect(t.refresh_token.length).toBeGreaterThan(40);
    const rows = await ds.getRepository(RefreshToken).find();
    expect(rows.some((r) => r.tokenHash === t.refresh_token)).toBe(false);
    expect(rows.every((r) => r.tokenHash.length === 64)).toBe(true);
  });

  it('renueva: devuelve tokens nuevos y el access token nuevo sirve', async () => {
    const t = await login('rt-a', 'pass-a-1');
    const res = await refresh(t.refresh_token).expect(201);
    expect(res.body.refresh_token).not.toBe(t.refresh_token);
    expect(res.body.user.userName).toBe('rt-a');
    await http().get('/users').set('Authorization', `Bearer ${res.body.access_token}`).expect(200);
  });

  it('un refresh token ya usado se rechaza y revoca toda su familia', async () => {
    const t = await login('rt-a', 'pass-a-1');
    const second = (await refresh(t.refresh_token).expect(201)).body.refresh_token as string;
    await refresh(t.refresh_token).expect(401); // reutilización
    await refresh(second).expect(401); // la familia entera quedó revocada
  });

  it('dos renovaciones simultáneas con el mismo token: solo una gana', async () => {
    const t = await login('rt-a', 'pass-a-1');
    const results = await Promise.all([refresh(t.refresh_token), refresh(t.refresh_token)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 401]);
  });

  it('un token inventado o vencido se rechaza', async () => {
    await refresh('x'.repeat(64)).expect(401);
    const t = await login('rt-b', 'pass-b-1');
    await ds.getRepository(RefreshToken).createQueryBuilder().update().set({ expiresAt: new Date(Date.now() - 1000) }).execute();
    await refresh(t.refresh_token).expect(401);
  });

  it('cerrar sesión revoca la familia', async () => {
    const t = await login('rt-c', 'pass-c-1');
    await http().post('/auth/logout').send({ refresh_token: t.refresh_token }).expect(201);
    await refresh(t.refresh_token).expect(401);
  });

  it('cambiar la contraseña cierra las demás sesiones', async () => {
    const s1 = await login('rt-d', 'pass-d-1');
    const s2 = await login('rt-d', 'pass-d-1');
    await http()
      .post('/auth/change-password')
      .set('Authorization', `Bearer ${s1.access_token}`)
      .send({ currentPassword: 'pass-d-1', newPassword: 'pass-d-2-nueva', confirmPassword: 'pass-d-2-nueva' })
      .expect(201);
    await refresh(s1.refresh_token).expect(401);
    await refresh(s2.refresh_token).expect(401);
    await login('rt-d', 'pass-d-2-nueva');
  });

  it('un usuario dado de baja no puede renovar', async () => {
    const users = ds.getRepository(User);
    await users.save(users.create({ userName: 'rt-gone', mail: 'gone@test.local', pass: 'pass-g-1', rol: UserRole.SELLER }));
    const t = await login('rt-gone', 'pass-g-1');
    await users.softDelete({ userName: 'rt-gone' });
    await refresh(t.refresh_token).expect(401);
  });
});
