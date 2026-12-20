-- Fee from the order-locked snapshot, one document per order, settings-backed dual-price constants.
-- Nothing destructive: existing rows keep their values; the unique index closes the
-- racing/retried duplicate-fee path.

BEGIN;

-- 1. One fee document per order.
CREATE UNIQUE INDEX IF NOT EXISTS "SupplierFeeInvoice_orderId_key"
  ON "SupplierFeeInvoice"("orderId");

-- 2. Settings-backed dual-price constants with the current values as defaults.
--    Existing PlatformSettings rows keep whatever they hold; new rows get the
--    code-constant defaults so behaviour does not change for existing tenants.
ALTER TABLE "PlatformSettings"
  ADD COLUMN IF NOT EXISTS "conversionBufferBps"    integer NOT NULL DEFAULT 1200,
  ADD COLUMN IF NOT EXISTS "minFactorBufferBps"     integer NOT NULL DEFAULT 800;

-- 3. Contract rate baselines may carry an explicit cash price alongside the
--    credit price, so a contract order uses the same dual-price engine as an
--    RFQ order. A null cashPrice means the contract states the credit price
--    only and must not have a cash price invented for it.
ALTER TABLE "ContractRateBaseline"
  ADD COLUMN IF NOT EXISTS "creditPrice" numeric(12,2),
  ADD COLUMN IF NOT EXISTS "cashPrice"   numeric(12,2);

-- 4. The credit price is the authoritative commercial term on a contract
--    baseline. When both are present, cash <= credit is enforced at the data
--    layer so a contract cannot express an inverted spread.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'contract_rate_baseline_cash_le_credit') THEN
    ALTER TABLE "ContractRateBaseline"
      ADD CONSTRAINT "contract_rate_baseline_cash_le_credit"
      CHECK ("cashPrice" IS NULL OR "creditPrice" IS NULL OR "cashPrice" <= "creditPrice");
  END IF;
END $$;

-- 5. Dispute fee hold lifecycle on the fee document.
ALTER TABLE "SupplierFeeInvoice"
  ADD COLUMN IF NOT EXISTS "holdReason" text,
  ADD COLUMN IF NOT EXISTS "heldAt" timestamp(3),
  ADD COLUMN IF NOT EXISTS "releasedAt" timestamp(3);

COMMIT;
