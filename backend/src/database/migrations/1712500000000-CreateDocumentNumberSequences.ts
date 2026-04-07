import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateDocumentNumberSequences1712500000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'document_number_sequences',
        columns: [
          {
            name: 'prefix',
            type: 'varchar',
            length: '20',
            isPrimary: true,
            comment: 'Prefijo del documento (VTA, FAC, NCV, etc)',
          },
          {
            name: 'next_value',
            type: 'integer',
            default: 1,
            comment: 'Próximo número de secuencia a usar',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('document_number_sequences');
  }
}
