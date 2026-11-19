import { MigrationInterface, QueryRunner } from "typeorm";

export class SellerGoals1795800000000 implements MigrationInterface {
    name = 'SellerGoals1795800000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "seller_goals" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "sellerId" uuid NOT NULL, "period" character varying(7) NOT NULL, "metric" character varying(20) NOT NULL, "targetAmount" integer NOT NULL, "notifiedMilestone" integer NOT NULL DEFAULT '0', "updatedByUserId" uuid, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_seller_goals_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_seller_goal_period" ON "seller_goals" ("period") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_seller_goal" ON "seller_goals" ("sellerId", "period", "metric") `);
        await queryRunner.query(`ALTER TABLE "seller_goals" ADD CONSTRAINT "FK_d752d1a169893ff349d73f5c6e3" FOREIGN KEY ("sellerId") REFERENCES "sellers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "seller_goals" DROP CONSTRAINT "FK_d752d1a169893ff349d73f5c6e3"`);
        await queryRunner.query(`DROP INDEX "public"."uq_seller_goal"`);
        await queryRunner.query(`DROP INDEX "public"."idx_seller_goal_period"`);
        await queryRunner.query(`DROP TABLE "seller_goals"`);
    }

}
