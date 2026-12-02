import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Transaction } from '../src/modules/transaction/domain/transaction.entity';
import { Person } from '../src/modules/person/domain/person.entity';
import { Customer } from '../src/modules/customer/domain/customer.entity';
import { User } from '../src/modules/user/domain/user.entity';
import { TransactionType } from '../src/shared/enums/transaction.enums';

/**
 * El folio de factura es único entre ventas, garantizado por la base (índice parcial).
 * Corre solo si TEST_DB_HOST está definido.
 */
const describeIfDb = process.env.TEST_DB_HOST ? describe : describe.skip;

describeIfDb('Folio de factura único (PostgreSQL)', () => {
  let ds: DataSource;
  let n = 0;
  let customerId: string;
  let userId: string;

  const insert = (type: TransactionType, invoiceFolio?: string) => {
    const repo = ds.getRepository(Transaction);
    return repo.save(
      repo.create({ type, amount: 1000, documentNumber: `T-${++n}`, invoiceFolio, customerId, userId } as Partial<Transaction>),
    );
  };

  beforeAll(async () => {
    ds = new DataSource({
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
    await ds.initialize();
    const person = await ds.getRepository(Person).save(ds.getRepository(Person).create({ firstName: 'Cliente', lastName: 'Folio' } as Partial<Person>));
    customerId = (await ds.getRepository(Customer).save(ds.getRepository(Customer).create({ id: person.id } as Partial<Customer>))).id;
    userId = (await ds.getRepository(User).save(ds.getRepository(User).create({ userName: 'folio-test', pass: 'x', mail: 'folio@test.cl', rol: 'ADMIN' } as unknown as Partial<User>))).id;
  });

  afterAll(async () => {
    if (ds?.isInitialized) await ds.destroy();
  });

  it('rechaza dos ventas con el mismo folio', async () => {
    await insert(TransactionType.SALE, 'F-1');
    await expect(insert(TransactionType.SALE, 'F-1')).rejects.toMatchObject({ code: '23505' });
  });

  it('rechaza el mismo folio en dos inserciones simultáneas', async () => {
    const results = await Promise.allSettled([insert(TransactionType.SALE, 'F-2'), insert(TransactionType.SALE, 'F-2')]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  });

  it('permite varias ventas sin folio y folios distintos', async () => {
    await insert(TransactionType.SALE);
    await insert(TransactionType.SALE);
    await insert(TransactionType.SALE, 'F-3');
    await insert(TransactionType.SALE, 'F-4');
  });

  it('no afecta a otros tipos de documento', async () => {
    await insert(TransactionType.SALE_ORDER, 'F-1');
    await insert(TransactionType.SALE_ORDER, 'F-1');
  });
});
