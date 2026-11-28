-- Additive-only reconciliation for two schema models that are live-reachable
-- but had no table: GET /api/v2/finance/ledger -> lib/accounting/ledger-summary.ts
-- queries ChartOfAccount and JournalLine. Creating them closes the runtime
-- 500 LEDGER_UNAVAILABLE without destructive DDL or rewriting production history.
-- Every statement is idempotent; safe to re-run.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'CoaAccountType') THEN
    CREATE TYPE "CoaAccountType" AS ENUM ('INVENTORY', 'GR_IR_CLEARING', 'AP_SUPPLIER', 'AP_FUNDER', 'AR_FUNDER', 'AP_HV_FEE', 'AR_HV_FEE', 'CASH_SUPPLIER', 'CASH_FUNDER', 'CREDIT_LINE', 'ACCRUED_INTEREST');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'JournalLineSide') THEN
    CREATE TYPE "JournalLineSide" AS ENUM ('DEBIT', 'CREDIT');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "ChartOfAccount" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "hotelId" TEXT,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "accountType" "CoaAccountType" NOT NULL,
  "parentCode" TEXT,
  "balance" DECIMAL(14, 2),
  "currency" TEXT NOT NULL DEFAULT 'EGP',
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "uuid" UUID DEFAULT gen_random_uuid(),
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "ChartOfAccount_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ChartOfAccount_tenantId_hotelId_code_key" ON "ChartOfAccount"("tenantId", "hotelId", "code");
CREATE INDEX IF NOT EXISTS "ChartOfAccount_tenantId_hotelId_idx" ON "ChartOfAccount"("tenantId", "hotelId");
CREATE INDEX IF NOT EXISTS "ChartOfAccount_tenantId_accountType_idx" ON "ChartOfAccount"("tenantId", "accountType");

CREATE TABLE IF NOT EXISTS "JournalLine" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "entryId" TEXT NOT NULL,
  "accountId" TEXT NOT NULL,
  "side" "JournalLineSide" NOT NULL,
  "amount" DECIMAL(14, 2) NOT NULL,
  "narration" TEXT,
  "poId" TEXT,
  "grnId" TEXT,
  "invoiceId" TEXT,
  "fundingId" TEXT,
  "scheduleId" TEXT,
  "paymentId" TEXT,
  "disputeId" TEXT,
  "creditNoteId" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "JournalLine_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "JournalLine_tenantId_entryId_idx" ON "JournalLine"("tenantId", "entryId");
CREATE INDEX IF NOT EXISTS "JournalLine_accountId_idx" ON "JournalLine"("accountId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'JournalLine_accountId_fkey') THEN
    ALTER TABLE "JournalLine" ADD CONSTRAINT "JournalLine_accountId_fkey"
      FOREIGN KEY ("accountId") REFERENCES "ChartOfAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;
