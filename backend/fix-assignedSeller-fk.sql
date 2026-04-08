-- Fix assignedSellerId FK constraint violation
-- This script cleans up orphaned assignedSellerId references before recreating the FK

-- Step 1: Drop the problematic FK constraint
ALTER TABLE "customers" DROP CONSTRAINT IF EXISTS "FK_e9de9381c820cffeaaf2287db34";

-- Step 2: Set assignedSellerId to NULL for any records that don't reference a valid seller
UPDATE "customers" 
SET "assignedSellerId" = NULL 
WHERE "assignedSellerId" IS NOT NULL 
  AND "assignedSellerId" NOT IN (SELECT "id" FROM "sellers");

-- Step 3: After restarting the app with TypeORM synchronize: true, 
--         it will automatically recreate the FK constraint with valid data
-- The constraint will be created as:
-- ALTER TABLE "customers" ADD CONSTRAINT "FK_e9de9381c820cffeaaf2287db34" 
--   FOREIGN KEY ("assignedSellerId") REFERENCES "sellers"("id") ON DELETE SET NULL ON UPDATE NO ACTION
