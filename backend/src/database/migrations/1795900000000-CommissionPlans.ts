import { MigrationInterface, QueryRunner } from "typeorm";

export class CommissionPlans1795900000000 implements MigrationInterface {
    name = 'CommissionPlans1795900000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "commission_plans" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "description" text, "bonusAmount" integer NOT NULL DEFAULT '0', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_commission_plans_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_commission_plan_name" ON "commission_plans" ("name") `);
        await queryRunner.query(`CREATE TABLE "commission_tiers" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "planId" uuid NOT NULL, "fromPercent" numeric(6,2) NOT NULL, "percentage" numeric(5,2) NOT NULL, CONSTRAINT "PK_commission_tiers_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_commission_tier" ON "commission_tiers" ("planId", "fromPercent") `);
        await queryRunner.query(`ALTER TABLE "commission_tiers" ADD CONSTRAINT "FK_0f7e228128b84a8bbf472d02448" FOREIGN KEY ("planId") REFERENCES "commission_plans"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "sellers" ADD "commissionPlanId" uuid`);
        await queryRunner.query(`ALTER TABLE "sellers" ADD CONSTRAINT "FK_497dd5f3158c650700d0a3b6b5c" FOREIGN KEY ("commissionPlanId") REFERENCES "commission_plans"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "commission_changes" ADD "oldPlanId" uuid`);
        await queryRunner.query(`ALTER TABLE "commission_changes" ADD "newPlanId" uuid`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "commission_changes" DROP COLUMN "newPlanId"`);
        await queryRunner.query(`ALTER TABLE "commission_changes" DROP COLUMN "oldPlanId"`);
        await queryRunner.query(`ALTER TABLE "sellers" DROP CONSTRAINT "FK_497dd5f3158c650700d0a3b6b5c"`);
        await queryRunner.query(`ALTER TABLE "sellers" DROP COLUMN "commissionPlanId"`);
        await queryRunner.query(`ALTER TABLE "commission_tiers" DROP CONSTRAINT "FK_0f7e228128b84a8bbf472d02448"`);
        await queryRunner.query(`DROP INDEX "public"."uq_commission_tier"`);
        await queryRunner.query(`DROP TABLE "commission_tiers"`);
        await queryRunner.query(`DROP INDEX "public"."uq_commission_plan_name"`);
        await queryRunner.query(`DROP TABLE "commission_plans"`);
    }

}
