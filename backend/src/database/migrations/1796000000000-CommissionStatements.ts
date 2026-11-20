import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Liquidaciones mensuales de comisión y su contabilización:
 * - tablas commission_statements y commission_statement_lines;
 * - el libro mayor admite asientos sin transacción de venta (transactionId nulo) y los vincula a la liquidación;
 * - crea las cuentas Comisiones por Pagar (2.1.02) y Comisiones de Ventas (5.2.01) si no existen.
 */
export class CommissionStatements1796000000000 implements MigrationInterface {
    name = 'CommissionStatements1796000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "commission_statements" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "documentNumber" character varying(50) NOT NULL, "sellerId" uuid NOT NULL, "period" character varying(7) NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'DRAFT', "commissionType" character varying(20) NOT NULL, "percentage" numeric(5,2) NOT NULL, "planId" uuid, "planName" character varying(100), "planSnapshot" json, "attainmentPercent" numeric(7,1), "netSales" integer NOT NULL, "creditNotesNet" integer NOT NULL, "netCollected" integer NOT NULL, "base" integer NOT NULL, "commissionAmount" integer NOT NULL, "adjustmentsAmount" integer NOT NULL DEFAULT '0', "totalAmount" integer NOT NULL, "generatedByUserId" uuid, "approvedByUserId" uuid, "approvedAt" TIMESTAMP, "paidByUserId" uuid, "paidAt" TIMESTAMP, "paymentReference" character varying(100), "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_commission_statements_document" UNIQUE ("documentNumber"), CONSTRAINT "PK_commission_statements_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_commission_statement_seller_period" ON "commission_statements" ("sellerId", "period") `);
        await queryRunner.query(`CREATE INDEX "idx_commission_statement_status" ON "commission_statements" ("status") `);
        await queryRunner.query(`CREATE INDEX "idx_commission_statement_period" ON "commission_statements" ("period") `);
        await queryRunner.query(`ALTER TABLE "commission_statements" ADD CONSTRAINT "FK_0b59fa96a8936744004ef12a0ce" FOREIGN KEY ("sellerId") REFERENCES "sellers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);

        await queryRunner.query(`CREATE TABLE "commission_statement_lines" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "statementId" uuid NOT NULL, "kind" character varying(20) NOT NULL, "transactionId" uuid, "documentNumber" character varying(50), "documentDate" TIMESTAMP, "net" integer NOT NULL DEFAULT '0', "commissionAmount" numeric(14,2), "sourceStatementId" uuid, "note" text, CONSTRAINT "PK_commission_statement_lines_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_commission_statement_line_statement" ON "commission_statement_lines" ("statementId") `);
        await queryRunner.query(`ALTER TABLE "commission_statement_lines" ADD CONSTRAINT "FK_b18e4c398f701a0c424b21059a4" FOREIGN KEY ("statementId") REFERENCES "commission_statements"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);

        await queryRunner.query(`ALTER TABLE "ledger" ALTER COLUMN "transactionId" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "ledger" ADD "commissionStatementId" uuid`);

        await queryRunner.query(`INSERT INTO "accounts" ("code", "name", "type", "normalBalance", "balance")
            SELECT '2.1.02', 'Comisiones por Pagar', 'LIABILITY', 'CREDIT', 0
            WHERE NOT EXISTS (SELECT 1 FROM "accounts" WHERE "code" = '2.1.02')`);
        await queryRunner.query(`INSERT INTO "accounts" ("code", "name", "type", "normalBalance", "balance")
            SELECT '5.2.01', 'Comisiones de Ventas', 'EXPENSE', 'DEBIT', 0
            WHERE NOT EXISTS (SELECT 1 FROM "accounts" WHERE "code" = '5.2.01')`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DELETE FROM "accounts" WHERE "code" IN ('2.1.02', '5.2.01') AND "balance" = 0`);
        await queryRunner.query(`ALTER TABLE "ledger" DROP COLUMN "commissionStatementId"`);
        // No se restaura NOT NULL: puede haber asientos de liquidaciones sin transacción.
        await queryRunner.query(`ALTER TABLE "commission_statement_lines" DROP CONSTRAINT "FK_b18e4c398f701a0c424b21059a4"`);
        await queryRunner.query(`DROP INDEX "public"."idx_commission_statement_line_statement"`);
        await queryRunner.query(`DROP TABLE "commission_statement_lines"`);
        await queryRunner.query(`ALTER TABLE "commission_statements" DROP CONSTRAINT "FK_0b59fa96a8936744004ef12a0ce"`);
        await queryRunner.query(`DROP INDEX "public"."idx_commission_statement_period"`);
        await queryRunner.query(`DROP INDEX "public"."idx_commission_statement_status"`);
        await queryRunner.query(`DROP INDEX "public"."uq_commission_statement_seller_period"`);
        await queryRunner.query(`DROP TABLE "commission_statements"`);
    }

}
