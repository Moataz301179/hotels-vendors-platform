-- Stock rows carry what the upload screen validates, including both prices.
-- Additive and nullable: existing rows keep working, nothing is rewritten.
BEGIN;

ALTER TABLE "SupplierStock"
  ADD COLUMN IF NOT EXISTS "size"        text,
  ADD COLUMN IF NOT EXISTS "batch"       text,
  ADD COLUMN IF NOT EXISTS "expiry"      text,
  ADD COLUMN IF NOT EXISTS "creditPrice" numeric(12,2),
  ADD COLUMN IF NOT EXISTS "cashPrice"   numeric(12,2),
  ADD COLUMN IF NOT EXISTS "bufferBps"   integer;

COMMENT ON COLUMN "SupplierStock"."creditPrice" IS 'Supplier credit price per unit, as submitted on the price list.';
COMMENT ON COLUMN "SupplierStock"."cashPrice" IS 'Supplier cash price per unit, as submitted on the price list.';
COMMENT ON COLUMN "SupplierStock"."bufferBps" IS 'Buffer between credit and cash price in basis points, stored as checked at upload.';

COMMIT;
