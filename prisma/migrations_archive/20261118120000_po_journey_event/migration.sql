-- PO Journey Event: append-only, hash-chained correlation log across all 4 pillars
-- HotelsVendors is a technical data orchestrator. No cash custody. No commercial decisions.
-- Every event carries the mandatory liability disclaimer.

CREATE TABLE IF NOT EXISTS "POJourneyEvent" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "hotelId" TEXT,
  "supplierId" TEXT,
  "carrierProfileId" TEXT,
  "factoringCompanyId" TEXT,
  "pillar" TEXT NOT NULL,
  "phase" TEXT NOT NULL,
  "actorRole" TEXT NOT NULL,
  "actorId" TEXT,
  "fromStatus" TEXT,
  "toStatus" TEXT,
  "payload" JSONB NOT NULL DEFAULT '{}',
  "evidenceHash" TEXT NOT NULL,
  "previousEventId" TEXT,
  "correlationId" TEXT NOT NULL,
  "slaDeadlineAt" TIMESTAMP(3),
  "slaBreachedAt" TIMESTAMP(3),
  "disclaimer" TEXT NOT NULL DEFAULT 'Restaurants for E-Marketing operates strictly as a technical data orchestrator. Zero liability for counterparty collection defaults.',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "POJourneyEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "POJourneyEvent_orderId_idx" ON "POJourneyEvent"("orderId");
CREATE INDEX IF NOT EXISTS "POJourneyEvent_correlationId_idx" ON "POJourneyEvent"("correlationId");
CREATE INDEX IF NOT EXISTS "POJourneyEvent_pillar_idx" ON "POJourneyEvent"("pillar");
CREATE INDEX IF NOT EXISTS "POJourneyEvent_tenantId_idx" ON "POJourneyEvent"("tenantId");
CREATE INDEX IF NOT EXISTS "POJourneyEvent_slaDeadlineAt_idx" ON "POJourneyEvent"("slaDeadlineAt");
CREATE INDEX IF NOT EXISTS "POJourneyEvent_createdAt_idx" ON "POJourneyEvent"("createdAt");

ALTER TYPE "EntityName" ADD VALUE IF NOT EXISTS 'PO_JOURNEY';

COMMENT ON TABLE "POJourneyEvent" IS 'Append-only, hash-chained correlation log for purchase-order journeys across procurement, approval, logistics, and payment pillars.';