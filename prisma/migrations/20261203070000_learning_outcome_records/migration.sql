-- OC-BEGIN: hv-ccp learning and outcome records (additive only)
-- Creates only new tables/enums for stage-1 learning/outcome capture.
-- No ALTER/DROP on existing tables or enums.

DO $$ BEGIN
  CREATE TYPE "HvLearningEventKind" AS ENUM ('RUN_LINEAGE', 'DECISION', 'OVERRIDE', 'EXECUTED_COMMITMENT', 'OUTCOME_OBSERVATION');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "HvDecisionAction" AS ENUM ('APPROVE', 'REJECT', 'DEFER', 'OVERRIDE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "HvCcpRunLineage" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "hotelId" TEXT NOT NULL,
  "solverRunId" TEXT NOT NULL,
  "inputHash" TEXT NOT NULL,
  "profileHash" TEXT,
  "triggeringEvent" TEXT NOT NULL,
  "triggeringRef" TEXT,
  "assumptionsJson" JSONB NOT NULL,
  "alternativesJson" JSONB NOT NULL,
  "boundGapBps" INTEGER,
  "blocked" BOOLEAN NOT NULL DEFAULT false,
  "blockerCodesJson" JSONB,
  "sampleLabel" TEXT NOT NULL DEFAULT 'Sample',
  "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "HvCcpRunLineage_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "HvCcpDecisionEvent" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "hotelId" TEXT NOT NULL,
  "solverRunId" TEXT NOT NULL,
  "action" "HvDecisionAction" NOT NULL,
  "reasonCode" TEXT,
  "reasonText" TEXT,
  "actorId" TEXT NOT NULL,
  "actorRole" TEXT,
  "replacementRunId" TEXT,
  "summaryHash" TEXT,
  "approvalRecordRef" TEXT,
  "originalSnapshotJson" JSONB NOT NULL,
  "sampleLabel" TEXT NOT NULL DEFAULT 'Sample',
  "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "HvCcpDecisionEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "HvCcpExecutedCommitment" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "hotelId" TEXT NOT NULL,
  "solverRunId" TEXT NOT NULL,
  "runLineId" TEXT NOT NULL,
  "quoteVersionId" TEXT NOT NULL,
  "poLineId" TEXT NOT NULL,
  "supplierRef" TEXT,
  "sku" TEXT,
  "qty" INTEGER NOT NULL,
  "unitPricePiastres" BIGINT NOT NULL,
  "lineTotalPiastres" BIGINT NOT NULL,
  "currency" TEXT NOT NULL,
  "promisedLeadDays" INTEGER,
  "promisedAt" TIMESTAMP(3),
  "originalSnapshotJson" JSONB NOT NULL,
  "sampleLabel" TEXT NOT NULL DEFAULT 'Sample',
  "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "HvCcpExecutedCommitment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "HvCcpOutcomeObservation" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "hotelId" TEXT NOT NULL,
  "solverRunId" TEXT,
  "executedCommitmentId" TEXT,
  "runLineId" TEXT,
  "poLineId" TEXT,
  "promisedQty" INTEGER,
  "deliveredQty" INTEGER,
  "acceptedQty" INTEGER,
  "promisedUnitPricePiastres" BIGINT,
  "actualUnitPricePiastres" BIGINT,
  "promisedLeadDays" INTEGER,
  "actualLeadDays" INTEGER,
  "deliveredAt" TIMESTAMP(3),
  "varianceReason" TEXT,
  "originalSnapshotJson" JSONB NOT NULL,
  "sampleLabel" TEXT NOT NULL DEFAULT 'Sample',
  "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "HvCcpOutcomeObservation_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "HvCcpRunLineage_tenantId_hotelId_recordedAt_idx" ON "HvCcpRunLineage"("tenantId", "hotelId", "recordedAt");
CREATE INDEX IF NOT EXISTS "HvCcpRunLineage_solverRunId_idx" ON "HvCcpRunLineage"("solverRunId");
CREATE INDEX IF NOT EXISTS "HvCcpRunLineage_inputHash_idx" ON "HvCcpRunLineage"("inputHash");

CREATE INDEX IF NOT EXISTS "HvCcpDecisionEvent_tenantId_hotelId_recordedAt_idx" ON "HvCcpDecisionEvent"("tenantId", "hotelId", "recordedAt");
CREATE INDEX IF NOT EXISTS "HvCcpDecisionEvent_solverRunId_idx" ON "HvCcpDecisionEvent"("solverRunId");
CREATE INDEX IF NOT EXISTS "HvCcpDecisionEvent_actorId_recordedAt_idx" ON "HvCcpDecisionEvent"("actorId", "recordedAt");

CREATE INDEX IF NOT EXISTS "HvCcpExecutedCommitment_tenantId_hotelId_recordedAt_idx" ON "HvCcpExecutedCommitment"("tenantId", "hotelId", "recordedAt");
CREATE INDEX IF NOT EXISTS "HvCcpExecutedCommitment_solverRunId_idx" ON "HvCcpExecutedCommitment"("solverRunId");
CREATE INDEX IF NOT EXISTS "HvCcpExecutedCommitment_quoteVersionId_idx" ON "HvCcpExecutedCommitment"("quoteVersionId");
CREATE INDEX IF NOT EXISTS "HvCcpExecutedCommitment_poLineId_idx" ON "HvCcpExecutedCommitment"("poLineId");

CREATE INDEX IF NOT EXISTS "HvCcpOutcomeObservation_tenantId_hotelId_recordedAt_idx" ON "HvCcpOutcomeObservation"("tenantId", "hotelId", "recordedAt");
CREATE INDEX IF NOT EXISTS "HvCcpOutcomeObservation_solverRunId_idx" ON "HvCcpOutcomeObservation"("solverRunId");
CREATE INDEX IF NOT EXISTS "HvCcpOutcomeObservation_executedCommitmentId_idx" ON "HvCcpOutcomeObservation"("executedCommitmentId");
CREATE INDEX IF NOT EXISTS "HvCcpOutcomeObservation_poLineId_idx" ON "HvCcpOutcomeObservation"("poLineId");
-- OC-END: hv-ccp learning and outcome records
