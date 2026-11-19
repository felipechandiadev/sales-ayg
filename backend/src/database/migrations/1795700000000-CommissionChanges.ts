import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Historial auditable de cambios de comisión.
 * Crea commission_changes y traslada el historial JSON antiguo de sellers (columna commissionHistory, que
 * queda sin uso). Los tipos anteriores no se guardaban en los cambios solo de porcentaje, así que se
 * reconstruyen recorriendo el historial desde el estado actual hacia atrás. La configuración inicial
 * (0 -> X, el registro más antiguo) no se migra: X rige desde siempre.
 */
export class CommissionChanges1795700000000 implements MigrationInterface {
    name = 'CommissionChanges1795700000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "commission_changes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "sellerId" uuid NOT NULL, "oldType" character varying(20) NOT NULL, "newType" character varying(20) NOT NULL, "oldPercentage" numeric(5,2) NOT NULL, "newPercentage" numeric(5,2) NOT NULL, "changedByUserId" uuid, "reason" text, "changedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_commission_changes_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_commission_change_seller" ON "commission_changes" ("sellerId", "changedAt") `);
        await queryRunner.query(`ALTER TABLE "commission_changes" ADD CONSTRAINT "FK_9eee7ea0020a8041d8b56307fbc" FOREIGN KEY ("sellerId") REFERENCES "sellers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);

        const sellers: Array<{ id: string; commissionType: string; commissionPercentage: string; commissionHistory: any }> =
            await queryRunner.query(`SELECT "id", "commissionType", "commissionPercentage", "commissionHistory" FROM "sellers"`);

        for (const seller of sellers) {
            const history: any[] = Array.isArray(seller.commissionHistory)
                ? seller.commissionHistory
                : typeof seller.commissionHistory === 'string'
                    ? JSON.parse(seller.commissionHistory)
                    : [];
            if (history.length === 0) continue;

            // Del más nuevo al más antiguo, partiendo del estado actual.
            const entries = history
                .filter((e) => e && !Number.isNaN(Date.parse(e.date)))
                .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
            let type = seller.commissionType;
            let percentage = Number(seller.commissionPercentage);

            for (let i = 0; i < entries.length; i++) {
                const entry = entries[i];
                const beforeType = entry.oldCommissionType ?? type;
                const beforePercentage = Number(entry.oldCommission) || 0;
                // El primer registro suele ser la configuración inicial (0 -> X) sobre el 0 con que nace todo
                // vendedor: X rige desde el principio, no desde esa fecha.
                const isInitialSetup = i === entries.length - 1 && beforePercentage === 0 && beforeType === type;
                if (!isInitialSetup && (beforeType !== type || beforePercentage !== percentage)) {
                    await queryRunner.query(
                        `INSERT INTO "commission_changes" ("sellerId", "oldType", "newType", "oldPercentage", "newPercentage", "reason", "changedAt")
                         VALUES ($1, $2, $3, $4, $5, $6, ($7)::timestamptz::timestamp)`,
                        [seller.id, beforeType, type, beforePercentage, percentage, 'Migrado del historial anterior', entry.date],
                    );
                }
                type = beforeType;
                percentage = beforePercentage;
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "commission_changes" DROP CONSTRAINT "FK_9eee7ea0020a8041d8b56307fbc"`);
        await queryRunner.query(`DROP INDEX "public"."idx_commission_change_seller"`);
        await queryRunner.query(`DROP TABLE "commission_changes"`);
    }

}
