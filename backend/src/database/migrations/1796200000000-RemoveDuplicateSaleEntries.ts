import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Elimina los asientos duplicados que dejaba la conversión de nota de venta a venta: además de los
 * asientos propios de la venta, un listener escribía otros tres sin cliente y con la palabra
 * "undefined" en la descripción. Solo se borran los que cumplen todo lo siguiente:
 *  - descripción con el formato exacto del listener;
 *  - sin cliente;
 *  - la misma venta tiene sus asientos propios (con cliente) en las tres cuentas.
 * El libro sigue cuadrando: cada venta pierde un debe y dos haberes que sumaban lo mismo.
 */
export class RemoveDuplicateSaleEntries1796200000000 implements MigrationInterface {
    name = 'RemoveDuplicateSaleEntries1796200000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DELETE FROM "ledger" d
            WHERE d."customerId" IS NULL
              AND (d."description" LIKE 'Venta undefined (Nota %'
                   OR d."description" = 'Ingresos venta undefined'
                   OR d."description" = 'IVA venta undefined (19%)')
              AND EXISTS (SELECT 1 FROM "ledger" o WHERE o."transactionId" = d."transactionId" AND o."customerId" IS NOT NULL AND o."accountCode" = '1.1.01' AND o."debit" > 0)
              AND EXISTS (SELECT 1 FROM "ledger" o WHERE o."transactionId" = d."transactionId" AND o."accountCode" = '4.1.01' AND o."credit" > 0 AND o."description" NOT LIKE '%undefined%')
              AND EXISTS (SELECT 1 FROM "ledger" o WHERE o."transactionId" = d."transactionId" AND o."accountCode" = '2.1.01' AND o."credit" > 0 AND o."description" NOT LIKE '%undefined%')
        `);
    }

    public async down(): Promise<void> {
        // Los asientos eliminados eran duplicados erróneos: no se restauran.
    }
}
