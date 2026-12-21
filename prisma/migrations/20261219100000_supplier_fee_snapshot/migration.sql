-- One order-locked supplier fee document per order plus settings-backed pricing.
BEGIN;

CREATE UNIQUE INDEX IF NOT EXISTS "SupplierFeeInvoice_orderId_key"
  ON "SupplierFeeInvoice"("orderId");

ALTER TABLE "SupplierFeeInvoice"
  ADD COLUMN IF NOT EXISTS "holdReason" text,
  ADD COLUMN IF NOT EXISTS "heldAt" timestamp(3),
  ADD COLUMN IF NOT EXISTS "releasedAt" timestamp(3);

ALTER TABLE "PlatformSettings"
  ADD COLUMN IF NOT EXISTS "conversionBufferBps" integer NOT NULL DEFAULT 1200,
  ADD COLUMN IF NOT EXISTS "minFactorBufferBps" integer NOT NULL DEFAULT 800;

ALTER TABLE "ContractRateBaseline"
  ADD COLUMN IF NOT EXISTS "creditPrice" numeric(12,2),
  ADD COLUMN IF NOT EXISTS "cashPrice" numeric(12,2);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'contract_rate_baseline_cash_le_credit') THEN
    ALTER TABLE "ContractRateBaseline"
      ADD CONSTRAINT "contract_rate_baseline_cash_le_credit"
      CHECK ("cashPrice" IS NULL OR "creditPrice" IS NULL OR "cashPrice" <= "creditPrice");
  END IF;
END $$;

COMMIT;
