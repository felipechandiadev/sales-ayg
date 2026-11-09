import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1794255043127 implements MigrationInterface {
    name = 'InitialSchema1794255043127'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "persons" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" character varying NOT NULL DEFAULT 'NATURAL', "firstName" character varying(100), "lastName" character varying(100), "businessName" character varying(255), "documentType" character varying, "documentNumber" character varying(50), "email" character varying(255), "phone" character varying(50), "address" text, "region" character varying, "commune" character varying(100), "bankAccounts" json, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, CONSTRAINT "UQ_a0c04f4e7d388a91117ca8daa99" UNIQUE ("documentNumber"), CONSTRAINT "PK_74278d8812a049233ce41440ac7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_a0c04f4e7d388a91117ca8daa9" ON "persons" ("documentNumber") `);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userName" character varying NOT NULL, "pass" character varying NOT NULL, "mail" character varying NOT NULL, "rol" character varying NOT NULL, "deletedAt" TIMESTAMP, "personId" uuid, CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "categories" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, "description" text, "imagePath" character varying, "isActive" boolean NOT NULL DEFAULT true, "parentId" uuid, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, CONSTRAINT "UQ_8b0be371d28245da6e4f4b61878" UNIQUE ("name"), CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "products" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(255) NOT NULL, "description" text, "sku" character varying(50), "price" integer DEFAULT '0', "unitId" uuid NOT NULL, "categoryId" uuid, "barcode" character varying(100), "active" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, CONSTRAINT "UQ_4c9fb58de893725258746385e16" UNIQUE ("name"), CONSTRAINT "UQ_c44ac33a05b144dd0d9ddcf9327" UNIQUE ("sku"), CONSTRAINT "UQ_adfc522baf9d9b19cd7d9461b7e" UNIQUE ("barcode"), CONSTRAINT "PK_0806c755e0aca124e67c0cf6d7d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "units" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(100) NOT NULL, "symbol" character varying(10) NOT NULL, "dimension" character varying NOT NULL, "conversionFactor" numeric(18,9) NOT NULL, "allowDecimals" boolean NOT NULL DEFAULT true, "isBase" boolean NOT NULL DEFAULT false, "base_unit_id" uuid, "active" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, CONSTRAINT "PK_5a8f2f064919b587d93936cb223" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_units_symbol" ON "units" ("symbol") `);
        await queryRunner.query(`CREATE TYPE "public"."sellers_commissiontype_enum" AS ENUM('SALES', 'COLLECTION')`);
        await queryRunner.query(`CREATE TABLE "sellers" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "commissionType" "public"."sellers_commissiontype_enum" NOT NULL DEFAULT 'SALES', "commissionPercentage" numeric(5,2) NOT NULL DEFAULT '0', "commissionHistory" json, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "userId" uuid NOT NULL, CONSTRAINT "REL_4c1c59db4ac1ed90a1a7c0ff3d" UNIQUE ("userId"), CONSTRAINT "PK_97337ccbf692c58e6c7682de8a2" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "customers" ("id" uuid NOT NULL, "creditLimit" integer NOT NULL DEFAULT '0', "currentBalance" integer NOT NULL DEFAULT '0', "paymentTermsDays" integer NOT NULL DEFAULT '0', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "assignedSellerId" uuid, CONSTRAINT "PK_133ec679a801fab5e070f73d3ea" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "debt_commitments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "transactionId" uuid NOT NULL, "dueDate" date NOT NULL, "documentNumber" character varying(20), "amount" integer NOT NULL, "status" character varying NOT NULL DEFAULT 'PENDING', "paymentMethod" character varying, "referenceNumber" character varying(100), "paymentTransactionId" uuid, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_7956197f8df9c06bd620a61f0a6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_debt_document_number" ON "debt_commitments" ("documentNumber") `);
        await queryRunner.query(`CREATE INDEX "idx_debt_due_date" ON "debt_commitments" ("dueDate") `);
        await queryRunner.query(`CREATE INDEX "idx_debt_status" ON "debt_commitments" ("status") `);
        await queryRunner.query(`CREATE TABLE "ledger" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "accountCode" character varying(20) NOT NULL, "debit" integer NOT NULL DEFAULT '0', "credit" integer NOT NULL DEFAULT '0', "transactionId" uuid NOT NULL, "customerId" uuid, "description" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_7a322e9157e5f42a16750ba2a20" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_ledger_customer" ON "ledger" ("customerId") `);
        await queryRunner.query(`CREATE INDEX "idx_ledger_transaction" ON "ledger" ("transactionId") `);
        await queryRunner.query(`CREATE INDEX "idx_ledger_account" ON "ledger" ("accountCode") `);
        await queryRunner.query(`CREATE TYPE "public"."transactions_status_enum" AS ENUM('PENDING', 'PAID', 'VOIDED', 'OPEN', 'CONFIRMED', 'ARCHIVED', 'PARTIALLY_PAID', 'OVERDUE', 'CANCELLED')`);
        await queryRunner.query(`CREATE TABLE "transactions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "documentNumber" character varying(50) NOT NULL, "type" character varying NOT NULL, "status" "public"."transactions_status_enum" NOT NULL DEFAULT 'PENDING', "dueDate" date, "customerId" uuid NOT NULL, "userId" uuid NOT NULL, "amount" integer NOT NULL, "paymentMethod" character varying, "metadata" json, "relatedTransactionId" uuid, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "isVoided" boolean NOT NULL DEFAULT false, "invoiceDocument" text, "invoiceFolio" character varying(50), CONSTRAINT "UQ_51979fe4d27bbe31332245501aa" UNIQUE ("documentNumber"), CONSTRAINT "PK_a219afd8dd77ed80f5a862f1db9" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_transaction_type" ON "transactions" ("type") `);
        await queryRunner.query(`CREATE INDEX "idx_transaction_customer" ON "transactions" ("customerId") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_transaction_document" ON "transactions" ("documentNumber") `);
        await queryRunner.query(`CREATE TABLE "document_number_sequences" ("prefix" character varying(20) NOT NULL, "next_value" integer NOT NULL DEFAULT '1', "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_4bf94e6a2b5cd6880f0575b4775" PRIMARY KEY ("prefix"))`);
        await queryRunner.query(`CREATE TABLE "payments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "supplier" character varying NOT NULL, "amount" integer NOT NULL, "paymentDate" TIMESTAMP NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_197ab7af18c93fbb0c9b28b4a59" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "notifications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" character varying(100) NOT NULL, "title" character varying(150) NOT NULL, "message" text NOT NULL, "icon" character varying, "action" character varying, "priority" character varying NOT NULL DEFAULT 'NORMAL', "isRead" boolean NOT NULL DEFAULT false, "readAt" TIMESTAMP, "channels" json NOT NULL, "sentAt" TIMESTAMP, "metadata" json, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "userId" uuid, CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "media" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "originalName" character varying NOT NULL, "fileName" character varying NOT NULL, "mimeType" character varying NOT NULL, "size" bigint NOT NULL, "cloudflareUrl" character varying, "localPath" character varying, "storageType" character varying NOT NULL, "entityType" character varying NOT NULL, "entityId" character varying NOT NULL, "metadata" json, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, CONSTRAINT "PK_f4e0fcac36e050de337b670d8bd" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_c58bf8951c9a6ba9277eebcbf5" ON "media" ("createdAt") `);
        await queryRunner.query(`CREATE INDEX "IDX_ad1d8f88bb27fb1a1c1e421c7e" ON "media" ("storageType") `);
        await queryRunner.query(`CREATE INDEX "IDX_27582f1cab418c54617bbd1a00" ON "media" ("entityType") `);
        await queryRunner.query(`CREATE INDEX "IDX_e6b244b16c0138a91867e01269" ON "media" ("entityType", "entityId") `);
        await queryRunner.query(`CREATE TABLE "companies" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "razonSocial" character varying(255) NOT NULL, "rut" character varying(15) NOT NULL, "giro" text, "direccionLegal" text NOT NULL, "telefono" character varying(50), "emailCorporativo" character varying(100), "bankAccounts" json, "logoUrl" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, CONSTRAINT "UQ_5d80d8df0f3b64b99fcb9165917" UNIQUE ("rut"), CONSTRAINT "PK_d4bc3e82a314fa9e29f652c2c22" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."company_accounts_accounttype_enum" AS ENUM('Cuenta Corriente', 'Cuenta de Ahorro', 'Cuenta de Inversión')`);
        await queryRunner.query(`CREATE TABLE "company_accounts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "companyId" uuid NOT NULL, "accountNumber" character varying(50) NOT NULL, "bankName" character varying(100) NOT NULL, "accountHolder" character varying(150) NOT NULL, "accountType" "public"."company_accounts_accounttype_enum" NOT NULL DEFAULT 'Cuenta Corriente', "isActive" boolean NOT NULL DEFAULT true, "notes" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, CONSTRAINT "PK_ea382c6acd455a5dfef80b50869" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "accounts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying(20) NOT NULL, "name" character varying(100) NOT NULL, "type" character varying(50) NOT NULL, "normalBalance" character varying(20) NOT NULL DEFAULT 'DEBIT', "balance" integer NOT NULL DEFAULT '0', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, CONSTRAINT "PK_5a7a02c20412299d198e097a8fe" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "journal_entries" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "debit" integer NOT NULL, "credit" integer NOT NULL, "description" text NOT NULL, "referenceType" character varying(50) NOT NULL, "referenceId" character varying(50) NOT NULL, "documentNumber" character varying(50) NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "accountId" uuid, CONSTRAINT "PK_a70368e64230434457c8d007ab3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "FK_ddd0d20e45dbd0d1536dc082039" FOREIGN KEY ("personId") REFERENCES "persons"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "categories" ADD CONSTRAINT "FK_9a6f051e66982b5f0318981bcaa" FOREIGN KEY ("parentId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "products" ADD CONSTRAINT "FK_c65251602de2a10b9c6e1af8511" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "products" ADD CONSTRAINT "FK_ff56834e735fa78a15d0cf21926" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "units" ADD CONSTRAINT "FK_a41662bc5e9140cf79b61cfa243" FOREIGN KEY ("base_unit_id") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "sellers" ADD CONSTRAINT "FK_4c1c59db4ac1ed90a1a7c0ff3df" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "customers" ADD CONSTRAINT "FK_133ec679a801fab5e070f73d3ea" FOREIGN KEY ("id") REFERENCES "persons"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "customers" ADD CONSTRAINT "FK_e9de9381c820cffeaaf2287db34" FOREIGN KEY ("assignedSellerId") REFERENCES "sellers"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "debt_commitments" ADD CONSTRAINT "FK_6cc6c841a1d704d24b1912b9013" FOREIGN KEY ("transactionId") REFERENCES "transactions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ledger" ADD CONSTRAINT "FK_ec148a48671d1b18321804bc5b6" FOREIGN KEY ("transactionId") REFERENCES "transactions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "transactions" ADD CONSTRAINT "FK_52a272e6c6a006922bc80d7e197" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "transactions" ADD CONSTRAINT "FK_6bb58f2b6e30cb51a6504599f41" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "transactions" ADD CONSTRAINT "FK_114322255b079f2624922d3922f" FOREIGN KEY ("relatedTransactionId") REFERENCES "transactions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "notifications" ADD CONSTRAINT "FK_692a909ee0fa9383e7859f9b406" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "company_accounts" ADD CONSTRAINT "FK_8de7d8907f3eeff0c3e7c26025c" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "journal_entries" ADD CONSTRAINT "FK_d789c02ca2db598dca36bb5929f" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "journal_entries" DROP CONSTRAINT "FK_d789c02ca2db598dca36bb5929f"`);
        await queryRunner.query(`ALTER TABLE "company_accounts" DROP CONSTRAINT "FK_8de7d8907f3eeff0c3e7c26025c"`);
        await queryRunner.query(`ALTER TABLE "notifications" DROP CONSTRAINT "FK_692a909ee0fa9383e7859f9b406"`);
        await queryRunner.query(`ALTER TABLE "transactions" DROP CONSTRAINT "FK_114322255b079f2624922d3922f"`);
        await queryRunner.query(`ALTER TABLE "transactions" DROP CONSTRAINT "FK_6bb58f2b6e30cb51a6504599f41"`);
        await queryRunner.query(`ALTER TABLE "transactions" DROP CONSTRAINT "FK_52a272e6c6a006922bc80d7e197"`);
        await queryRunner.query(`ALTER TABLE "ledger" DROP CONSTRAINT "FK_ec148a48671d1b18321804bc5b6"`);
        await queryRunner.query(`ALTER TABLE "debt_commitments" DROP CONSTRAINT "FK_6cc6c841a1d704d24b1912b9013"`);
        await queryRunner.query(`ALTER TABLE "customers" DROP CONSTRAINT "FK_e9de9381c820cffeaaf2287db34"`);
        await queryRunner.query(`ALTER TABLE "customers" DROP CONSTRAINT "FK_133ec679a801fab5e070f73d3ea"`);
        await queryRunner.query(`ALTER TABLE "sellers" DROP CONSTRAINT "FK_4c1c59db4ac1ed90a1a7c0ff3df"`);
        await queryRunner.query(`ALTER TABLE "units" DROP CONSTRAINT "FK_a41662bc5e9140cf79b61cfa243"`);
        await queryRunner.query(`ALTER TABLE "products" DROP CONSTRAINT "FK_ff56834e735fa78a15d0cf21926"`);
        await queryRunner.query(`ALTER TABLE "products" DROP CONSTRAINT "FK_c65251602de2a10b9c6e1af8511"`);
        await queryRunner.query(`ALTER TABLE "categories" DROP CONSTRAINT "FK_9a6f051e66982b5f0318981bcaa"`);
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_ddd0d20e45dbd0d1536dc082039"`);
        await queryRunner.query(`DROP TABLE "journal_entries"`);
        await queryRunner.query(`DROP TABLE "accounts"`);
        await queryRunner.query(`DROP TABLE "company_accounts"`);
        await queryRunner.query(`DROP TYPE "public"."company_accounts_accounttype_enum"`);
        await queryRunner.query(`DROP TABLE "companies"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e6b244b16c0138a91867e01269"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_27582f1cab418c54617bbd1a00"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ad1d8f88bb27fb1a1c1e421c7e"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c58bf8951c9a6ba9277eebcbf5"`);
        await queryRunner.query(`DROP TABLE "media"`);
        await queryRunner.query(`DROP TABLE "notifications"`);
        await queryRunner.query(`DROP TABLE "payments"`);
        await queryRunner.query(`DROP TABLE "document_number_sequences"`);
        await queryRunner.query(`DROP INDEX "public"."idx_transaction_document"`);
        await queryRunner.query(`DROP INDEX "public"."idx_transaction_customer"`);
        await queryRunner.query(`DROP INDEX "public"."idx_transaction_type"`);
        await queryRunner.query(`DROP TABLE "transactions"`);
        await queryRunner.query(`DROP TYPE "public"."transactions_status_enum"`);
        await queryRunner.query(`DROP INDEX "public"."idx_ledger_account"`);
        await queryRunner.query(`DROP INDEX "public"."idx_ledger_transaction"`);
        await queryRunner.query(`DROP INDEX "public"."idx_ledger_customer"`);
        await queryRunner.query(`DROP TABLE "ledger"`);
        await queryRunner.query(`DROP INDEX "public"."idx_debt_status"`);
        await queryRunner.query(`DROP INDEX "public"."idx_debt_due_date"`);
        await queryRunner.query(`DROP INDEX "public"."idx_debt_document_number"`);
        await queryRunner.query(`DROP TABLE "debt_commitments"`);
        await queryRunner.query(`DROP TABLE "customers"`);
        await queryRunner.query(`DROP TABLE "sellers"`);
        await queryRunner.query(`DROP TYPE "public"."sellers_commissiontype_enum"`);
        await queryRunner.query(`DROP INDEX "public"."uq_units_symbol"`);
        await queryRunner.query(`DROP TABLE "units"`);
        await queryRunner.query(`DROP TABLE "products"`);
        await queryRunner.query(`DROP TABLE "categories"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a0c04f4e7d388a91117ca8daa9"`);
        await queryRunner.query(`DROP TABLE "persons"`);
    }

}
