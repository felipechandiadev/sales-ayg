import { MigrationInterface, QueryRunner } from "typeorm";

export class CashSettlements1795091418920 implements MigrationInterface {
    name = 'CashSettlements1795091418920'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "cash_settlements" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "documentNumber" character varying(50) NOT NULL, "sellerUserId" uuid NOT NULL, "amount" integer NOT NULL, "expectedAmount" integer NOT NULL, "difference" integer NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'PENDING', "notes" text, "mediaIds" json, "reviewedByUserId" uuid, "reviewedAt" TIMESTAMP, "rejectionReason" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_d50639886bc84c764c9c5360323" UNIQUE ("documentNumber"), CONSTRAINT "PK_cee5a5ba5d8f2f9488aa5743cbc" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_cash_settlement_status" ON "cash_settlements" ("status") `);
        await queryRunner.query(`CREATE INDEX "idx_cash_settlement_seller" ON "cash_settlements" ("sellerUserId") `);
        await queryRunner.query(`ALTER TABLE "cash_settlements" ADD CONSTRAINT "FK_03984ab1df0db74404145a89351" FOREIGN KEY ("sellerUserId") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "cash_settlements" DROP CONSTRAINT "FK_03984ab1df0db74404145a89351"`);
        await queryRunner.query(`DROP INDEX "public"."idx_cash_settlement_seller"`);
        await queryRunner.query(`DROP INDEX "public"."idx_cash_settlement_status"`);
        await queryRunner.query(`DROP TABLE "cash_settlements"`);
    }

}
