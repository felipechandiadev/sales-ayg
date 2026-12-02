import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Folio de factura único entre ventas (type = 'SALE'), respaldado por la base.
 * La regla de aplicación (409) ya existía; esto cierra la carrera entre dos conversiones simultáneas.
 * Falla con un mensaje claro que lista los folios repetidos, si los hay: hay que resolverlos antes
 * (renumerar o anular) y volver a ejecutar la migración.
 */
export class UniqueSaleInvoiceFolio1796100000000 implements MigrationInterface {
    name = 'UniqueSaleInvoiceFolio1796100000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        const dups: Array<{ invoiceFolio: string; n: string }> = await queryRunner.query(
            `SELECT "invoiceFolio", count(*) AS n FROM "transactions" WHERE "type" = 'SALE' AND "invoiceFolio" IS NOT NULL GROUP BY "invoiceFolio" HAVING count(*) > 1 ORDER BY "invoiceFolio"`,
        );
        if (dups.length > 0) {
            const list = dups.slice(0, 20).map((d) => `${d.invoiceFolio} (${d.n})`).join(', ');
            throw new Error(`Hay ${dups.length} folios de factura repetidos en ventas: ${list}. Resuélvalos antes de aplicar esta migración.`);
        }
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_transaction_sale_invoice_folio" ON "transactions" ("invoiceFolio") WHERE "type" = 'SALE' AND "invoiceFolio" IS NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."uq_transaction_sale_invoice_folio"`);
    }
}
