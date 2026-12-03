-- Fee model, Postgres-native.
-- Applies to: Order fee lock, PlatformSettings default rate, goods-invoice fee removal,
-- and the separate supplier fee invoice document.
-- Not applied anywhere yet. Reviewed before it runs.

BEGIN;

-- 1. The order carries the fee that was in force when it was placed.
ALTER TABLE "Order"
  ADD COLUMN IF NOT EXISTS "feeBase"        numeric(12,2),
  ADD COLUMN IF NOT EXISTS "appliedFeeRate" numeric(5,2),
  ADD COLUMN IF NOT EXISTS "feeAmount"      numeric(12,2);

COMMENT ON COLUMN "Order"."feeBase" IS 'Merchandise subtotal at placement, before VAT and before delivery.';
COMMENT ON COLUMN "Order"."appliedFeeRate" IS 'Percentage locked from PlatformSettings at placement. Never recomputed.';
COMMENT ON COLUMN "Order"."feeAmount" IS 'Fee charged to the supplier for this order, locked at placement.';

-- 2. Default rate becomes 1 percent. Existing rows keep their stored value.
ALTER TABLE "PlatformSettings"
  ALTER COLUMN "platformFeeRate" SET DEFAULT 1;

-- 3. The goods invoice no longer carries a fee. All three columns default to 0 and
--    nothing in the codebase writes them; they are dropped rather than left empty.
ALTER TABLE "Invoice"
  DROP COLUMN IF EXISTS "platformFee",
  DROP COLUMN IF EXISTS "platformFeeRate",
  DROP COLUMN IF EXISTS "hotelAdminFeeRate";

-- 4. The supplier fee invoice is its own document, keyed to one order.
CREATE TABLE IF NOT EXISTS "SupplierFeeInvoice" (
  "id"          text          NOT NULL,
  "feeNumber"   text          NOT NULL,
  "orderId"     text          NOT NULL,
  "supplierId"  text          NOT NULL,
  "tenantId"    text          NOT NULL,
  "currency"    text          NOT NULL DEFAULT 'EGP',
  "feeBase"     numeric(12,2) NOT NULL,
  "appliedRate" numeric(5,2)  NOT NULL,
  "feeAmount"   numeric(12,2) NOT NULL,
  "status"      text          NOT NULL DEFAULT 'ISSUED',
  "issuedAt"    timestamp(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt"   timestamp(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   timestamp(3)  NOT NULL,
  "uuid"        uuid          DEFAULT gen_random_uuid(),
  "deletedAt"   timestamp(3),
  CONSTRAINT "SupplierFeeInvoice_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "SupplierFeeInvoice_feeNumber_key" ON "SupplierFeeInvoice"("feeNumber");
CREATE INDEX IF NOT EXISTS "SupplierFeeInvoice_tenantId_idx"   ON "SupplierFeeInvoice"("tenantId");
CREATE INDEX IF NOT EXISTS "SupplierFeeInvoice_supplierId_idx" ON "SupplierFeeInvoice"("supplierId");
CREATE INDEX IF NOT EXISTS "SupplierFeeInvoice_orderId_idx"    ON "SupplierFeeInvoice"("orderId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SupplierFeeInvoice_orderId_fkey') THEN
    ALTER TABLE "SupplierFeeInvoice"
      ADD CONSTRAINT "SupplierFeeInvoice_orderId_fkey"
      FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SupplierFeeInvoice_supplierId_fkey') THEN
    ALTER TABLE "SupplierFeeInvoice"
      ADD CONSTRAINT "SupplierFeeInvoice_supplierId_fkey"
      FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SupplierFeeInvoice_tenantId_fkey') THEN
    ALTER TABLE "SupplierFeeInvoice"
      ADD CONSTRAINT "SupplierFeeInvoice_tenantId_fkey"
      FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

COMMIT;
