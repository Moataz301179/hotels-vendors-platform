-- Payment release protections. Additive and idempotent: safe to re-run.
-- NOT APPLIED anywhere. Apply only after a fresh backup, with the reviewer's sign-off.

DO $$ BEGIN
  CREATE TYPE "ReleaseStatus" AS ENUM ('INTENT','SUBMITTING','UNKNOWN_OUTCOME','SUBMITTED','CONFIRMED','FAILED','VOID');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "PaymentRelease" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "funder" TEXT NOT NULL,
  "invoiceId" TEXT NOT NULL,
  "orderId" TEXT,
  "supplierId" TEXT,
  "amount" DECIMAL(12,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'EGP',
  "status" "ReleaseStatus" NOT NULL DEFAULT 'INTENT',
  "idempotencyKey" TEXT NOT NULL,
  "payloadHash" TEXT NOT NULL,
  "payloadSnapshot" TEXT NOT NULL,
  "recordHash" TEXT NOT NULL,
  "attemptCount" INTEGER NOT NULL DEFAULT 0,
  "version" INTEGER NOT NULL DEFAULT 0,
  "nextAttemptAt" TIMESTAMP(3),
  "lastError" TEXT,
  "funderInstructionId" TEXT,
  "funderFundingId" TEXT,
  "submittedAt" TIMESTAMP(3),
  "confirmedAt" TIMESTAMP(3),
  "releasedByUserId" TEXT,
  "releasedByRole" TEXT,
  "approvedByUserId" TEXT,
  "approvedByRole" TEXT,
  "approvedAt" TIMESTAMP(3),
  "anomaly" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PaymentRelease_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PaymentRelease_idempotencyKey_key" ON "PaymentRelease"("idempotencyKey");
CREATE INDEX IF NOT EXISTS "PaymentRelease_tenantId_status_idx" ON "PaymentRelease"("tenantId","status");
CREATE INDEX IF NOT EXISTS "PaymentRelease_status_nextAttemptAt_idx" ON "PaymentRelease"("status","nextAttemptAt");
CREATE INDEX IF NOT EXISTS "PaymentRelease_invoiceId_idx" ON "PaymentRelease"("invoiceId");
CREATE INDEX IF NOT EXISTS "PaymentRelease_funder_funderInstructionId_idx" ON "PaymentRelease"("funder","funderInstructionId");

CREATE TABLE IF NOT EXISTS "PaymentReleaseAttempt" (
  "id" TEXT NOT NULL,
  "releaseId" TEXT NOT NULL,
  "attemptNo" INTEGER NOT NULL,
  "idempotencyKey" TEXT NOT NULL,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finishedAt" TIMESTAMP(3),
  "outcome" TEXT NOT NULL,
  "httpStatus" INTEGER,
  "funderInstructionId" TEXT,
  "errorClass" TEXT,
  "errorMessage" TEXT,
  CONSTRAINT "PaymentReleaseAttempt_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PaymentReleaseAttempt_releaseId_attemptNo_key" ON "PaymentReleaseAttempt"("releaseId","attemptNo");
CREATE INDEX IF NOT EXISTS "PaymentReleaseAttempt_idempotencyKey_idx" ON "PaymentReleaseAttempt"("idempotencyKey");

CREATE TABLE IF NOT EXISTS "PaymentReleaseEvent" (
  "id" TEXT NOT NULL,
  "releaseId" TEXT NOT NULL,
  "seq" INTEGER NOT NULL,
  "type" TEXT NOT NULL,
  "prevHash" TEXT,
  "hash" TEXT NOT NULL,
  "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "actor" TEXT,
  "detail" TEXT,
  CONSTRAINT "PaymentReleaseEvent_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PaymentReleaseEvent_releaseId_seq_key" ON "PaymentReleaseEvent"("releaseId","seq");

CREATE TABLE IF NOT EXISTS "FunderEventLog" (
  "id" TEXT NOT NULL,
  "funder" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "payloadHash" TEXT NOT NULL,
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "processedAt" TIMESTAMP(3),
  "outcome" TEXT,
  CONSTRAINT "FunderEventLog_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "FunderEventLog_funder_eventId_key" ON "FunderEventLog"("funder","eventId");

DO $$ BEGIN
  ALTER TABLE "PaymentReleaseAttempt" ADD CONSTRAINT "PaymentReleaseAttempt_releaseId_fkey"
    FOREIGN KEY ("releaseId") REFERENCES "PaymentRelease"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "PaymentReleaseEvent" ADD CONSTRAINT "PaymentReleaseEvent_releaseId_fkey"
    FOREIGN KEY ("releaseId") REFERENCES "PaymentRelease"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
