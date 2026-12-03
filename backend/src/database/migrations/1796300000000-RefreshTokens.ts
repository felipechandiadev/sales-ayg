import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Refresh tokens: sesión renovable. Solo se guarda el hash del token; cada uso lo rota y, si un
 * token revocado se presenta de nuevo, se revoca toda su familia.
 */
export class RefreshTokens1796300000000 implements MigrationInterface {
    name = 'RefreshTokens1796300000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "refresh_tokens" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "userId" uuid NOT NULL,
            "familyId" uuid NOT NULL,
            "tokenHash" character varying(64) NOT NULL,
            "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
            "revokedAt" TIMESTAMP WITH TIME ZONE,
            "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_refresh_tokens_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_refresh_tokens_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
        )`);
        await queryRunner.query(`CREATE INDEX "idx_refresh_tokens_user" ON "refresh_tokens" ("userId")`);
        await queryRunner.query(`CREATE INDEX "idx_refresh_tokens_family" ON "refresh_tokens" ("familyId")`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_refresh_tokens_hash" ON "refresh_tokens" ("tokenHash")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "refresh_tokens"`);
    }
}
