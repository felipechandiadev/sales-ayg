import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Auditoría: tabla de solo agregar. Los triggers rechazan UPDATE, DELETE y TRUNCATE, de modo que ni
 * un error de la aplicación ni una consulta manual descuidada puedan alterar el historial.
 */
export class AuditLogs1796400000000 implements MigrationInterface {
    name = 'AuditLogs1796400000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "audit_logs" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "actorId" uuid,
            "actorName" character varying(120),
            "actorRole" character varying(20),
            "action" character varying(60) NOT NULL,
            "entityType" character varying(40),
            "entityId" character varying(64),
            "details" jsonb,
            "ip" character varying(64),
            CONSTRAINT "PK_audit_logs_id" PRIMARY KEY ("id")
        )`);
        await queryRunner.query(`CREATE INDEX "idx_audit_logs_created" ON "audit_logs" ("createdAt")`);
        await queryRunner.query(`CREATE INDEX "idx_audit_logs_actor" ON "audit_logs" ("actorId")`);
        await queryRunner.query(`CREATE INDEX "idx_audit_logs_action" ON "audit_logs" ("action")`);
        await queryRunner.query(`CREATE INDEX "idx_audit_logs_entity" ON "audit_logs" ("entityType", "entityId")`);
        await queryRunner.query(`CREATE FUNCTION "audit_logs_append_only"() RETURNS trigger AS $$
            BEGIN
                RAISE EXCEPTION 'audit_logs es de solo agregar: no admite % ', TG_OP;
            END;
            $$ LANGUAGE plpgsql`);
        await queryRunner.query(`CREATE TRIGGER "audit_logs_no_change" BEFORE UPDATE OR DELETE ON "audit_logs" FOR EACH ROW EXECUTE FUNCTION "audit_logs_append_only"()`);
        await queryRunner.query(`CREATE TRIGGER "audit_logs_no_truncate" BEFORE TRUNCATE ON "audit_logs" FOR EACH STATEMENT EXECUTE FUNCTION "audit_logs_append_only"()`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "audit_logs"`);
        await queryRunner.query(`DROP FUNCTION "audit_logs_append_only"()`);
    }
}
