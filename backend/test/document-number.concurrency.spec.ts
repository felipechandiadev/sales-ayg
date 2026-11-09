import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { DocumentNumberService } from '../src/modules/transaction/application/document-number.service';

/**
 * Concurrency test for DocumentNumberService against a real PostgreSQL.
 *
 * Runs only when TEST_DB_HOST is set, e.g.:
 *   TEST_DB_HOST=127.0.0.1 TEST_DB_PORT=5432 TEST_DB_USER=postgres \
 *   TEST_DB_PASSWORD= TEST_DB_NAME=salestest npx jest document-number
 */
const enabled = !!process.env.TEST_DB_HOST;
const describeIfDb = enabled ? describe : describe.skip;

describeIfDb('DocumentNumberService (concurrency, PostgreSQL)', () => {
  let dataSource: DataSource;
  let service: DocumentNumberService;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'postgres',
      host: process.env.TEST_DB_HOST,
      port: Number(process.env.TEST_DB_PORT ?? 5432),
      username: process.env.TEST_DB_USER ?? 'postgres',
      password: process.env.TEST_DB_PASSWORD ?? '',
      database: process.env.TEST_DB_NAME ?? 'salestest',
      entities: [__dirname + '/../src/**/*.entity.ts'],
      synchronize: true,
      dropSchema: true,
    });
    await dataSource.initialize();
    service = new DocumentNumberService();
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) await dataSource.destroy();
  });

  it('returns unique, consecutive numbers under parallel load', async () => {
    const N = 40;
    const numbers = await Promise.all(
      Array.from({ length: N }, () =>
        dataSource.transaction((manager) => service.next('VTA', manager)),
      ),
    );

    expect(new Set(numbers).size).toBe(N);
    const expected = Array.from({ length: N }, (_, i) => `VTA-${String(i + 1).padStart(6, '0')}`);
    expect([...numbers].sort()).toEqual(expected);
  });

  it('does not consume a number when the transaction rolls back', async () => {
    const before = await dataSource.transaction((m) => service.next('NC', m));

    await expect(
      dataSource.transaction(async (manager) => {
        await service.next('NC', manager);
        throw new Error('rollback on purpose');
      }),
    ).rejects.toThrow('rollback on purpose');

    const after = await dataSource.transaction((m) => service.next('NC', m));
    expect(before).toBe('NC-000001');
    expect(after).toBe('NC-000002');
  });

  it('keeps independent sequences per prefix', async () => {
    const cp = await dataSource.transaction((m) => service.next('CP', m, dataSource.getMetadata('DebtCommitment').target));
    const cob = await dataSource.transaction((m) => service.next('COB', m));
    expect(cp).toBe('CP-000001');
    expect(cob).toBe('COB-000001');
  });

  it('rejects invalid prefixes', async () => {
    await expect(
      dataSource.transaction((m) => service.next('vta; DROP', m)),
    ).rejects.toThrow('Invalid document prefix');
  });
});
