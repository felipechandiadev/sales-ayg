import { EntityManager, EntityTarget, ObjectLiteral } from 'typeorm';
import { Customer } from '../../customer/domain/customer.entity';

/**
 * Concurrency helpers for the money flows. Both must be called with the transactional
 * EntityManager, never with a plain repository.
 */

/**
 * Locks one row (SELECT ... FOR UPDATE) until the surrounding transaction ends.
 *
 * Call it BEFORE reading the row you are going to decide on: a concurrent request for the same row
 * waits here, and its next read already sees what the first one committed. This is what stops two
 * simultaneous payments from paying the same commitment, or two voids from reversing a sale twice.
 */
export async function lockRowById(
  manager: EntityManager,
  entity: EntityTarget<ObjectLiteral>,
  id: string,
): Promise<void> {
  const table = manager.connection.getMetadata(entity).tableName;
  await manager.query(`SELECT 1 FROM "${table}" WHERE "id" = $1 FOR UPDATE`, [id]);
}

/**
 * Adds `delta` (negative to subtract) to a customer's balance with a single atomic
 * UPDATE ... SET balance = balance + delta, so concurrent operations on the same customer
 * can never overwrite each other (a read-modify-write would lose one of them).
 */
export async function adjustCustomerBalance(manager: EntityManager, customerId: string, delta: number): Promise<void> {
  if (!delta) return;
  const repo = manager.getRepository(Customer);
  if (delta > 0) {
    await repo.increment({ id: customerId }, 'currentBalance', delta);
  } else {
    await repo.decrement({ id: customerId }, 'currentBalance', -delta);
  }
}
