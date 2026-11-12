import { Injectable } from '@nestjs/common';
import { EntityManager, EntityTarget, ObjectLiteral } from 'typeorm';
import { DocumentNumberSequence } from '../domain/document-number-sequence.entity';
import { Transaction } from '../domain/transaction.entity';

/**
 * Generates sequential document numbers (e.g. "VTA-000042") safely under concurrency.
 *
 * Must be called inside a transaction (pass the transactional EntityManager).
 * The sequence row is locked with SELECT ... FOR UPDATE, so concurrent callers
 * are serialized and never receive the same number. If the transaction rolls
 * back, the increment rolls back too, so no gaps are created.
 *
 * On first use for a prefix, the sequence is initialized from the highest
 * number already stored in the source table, so existing data is respected.
 */
@Injectable()
export class DocumentNumberService {
  private static readonly PREFIX_PATTERN = /^[A-Z]{2,5}$/;

  async next(
    prefix: string,
    manager: EntityManager,
    source: EntityTarget<ObjectLiteral> = Transaction,
  ): Promise<string> {
    if (!DocumentNumberService.PREFIX_PATTERN.test(prefix)) {
      throw new Error(`Invalid document prefix: ${prefix}`);
    }

    await this.ensureSequence(prefix, manager, source);

    const repo = manager.getRepository(DocumentNumberSequence);
    const sequence = await repo.findOne({
      where: { prefix },
      lock: { mode: 'pessimistic_write' },
    });
    if (!sequence) {
      throw new Error(`Document sequence not found for prefix ${prefix}`);
    }

    const value = sequence.next_value;
    await repo.update({ prefix }, { next_value: value + 1 });

    return `${prefix}-${String(value).padStart(6, '0')}`;
  }

  /**
   * Creates the sequence row if missing, seeded with max(existing) + 1.
   * ON CONFLICT DO NOTHING makes concurrent first-time creation safe.
   */
  private async ensureSequence(
    prefix: string,
    manager: EntityManager,
    source: EntityTarget<ObjectLiteral>,
  ): Promise<void> {
    const sourceMeta = manager.connection.getMetadata(source);
    const column = sourceMeta.findColumnWithPropertyName('documentNumber');
    if (!column) {
      throw new Error(`Entity ${sourceMeta.name} has no documentNumber column`);
    }

    const sequenceTable = manager.connection.getMetadata(DocumentNumberSequence).tableName;
    const docCol = `"${column.databaseName}"`;
    const docTable = `"${sourceMeta.tableName}"`;

    await manager.query(
      `INSERT INTO "${sequenceTable}" (prefix, next_value)
       SELECT $1, COALESCE(MAX(CAST(split_part(${docCol}, '-', 2) AS INTEGER)), 0) + 1
       FROM ${docTable}
       WHERE ${docCol} ~ $2
       ON CONFLICT (prefix) DO NOTHING`,
      [prefix, `^${prefix}-[0-9]{1,9}$`],
    );
  }
}
