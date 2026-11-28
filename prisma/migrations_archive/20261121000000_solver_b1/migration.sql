-- Solver Layer — Batch 1.
-- Adds the idempotent publisher log key (B1a) and the write-once
-- FunderReadinessCheck -> gate bridge row (B1b). Both are tenant-scoped and
-- carry no supplier/hotel identity, no binding offer and no settlement write.

CREATE TABLE "PublisherLogKey" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "publisherSlug" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "rowHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "PublisherLogKey_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PublisherLogKey_keyHash_key" ON "PublisherLogKey"("keyHash");
CREATE UNIQUE INDEX "PublisherLogKey_rowHash_key" ON "PublisherLogKey"("rowHash");
CREATE UNIQUE INDEX "PublisherLogKey_uuid_key" ON "PublisherLogKey"("uuid");
CREATE INDEX "PublisherLogKey_tenantId_category_sku_idx" ON "PublisherLogKey"("tenantId", "category", "sku");
CREATE INDEX "PublisherLogKey_tenantId_publisherSlug_idx" ON "PublisherLogKey"("tenantId", "publisherSlug");

CREATE TABLE "FunderReadinessRow" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "funderReadinessId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'CHECKLIST_STARTED',
    "gateOutcome" TEXT NOT NULL DEFAULT 'PENDING',
    "gateReason" TEXT,
    "decidedAt" TIMESTAMP(3),
    "deadlineAt" TIMESTAMP(3),
    "dlqMovedAt" TIMESTAMP(3),
    "dlqReason" TEXT,
    "notified" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),

    CONSTRAINT "FunderReadinessRow_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "FunderReadinessRow_funderReadinessId_key" ON "FunderReadinessRow"("funderReadinessId");
CREATE UNIQUE INDEX "FunderReadinessRow_uuid_key" ON "FunderReadinessRow"("uuid");
CREATE INDEX "FunderReadinessRow_tenantId_status_idx" ON "FunderReadinessRow"("tenantId", "status");
CREATE INDEX "FunderReadinessRow_tenantId_gateOutcome_idx" ON "FunderReadinessRow"("tenantId", "gateOutcome");
CREATE INDEX "FunderReadinessRow_deadlineAt_idx" ON "FunderReadinessRow"("deadlineAt");

ALTER TABLE "PublisherLogKey" ADD CONSTRAINT "PublisherLogKey_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FunderReadinessRow" ADD CONSTRAINT "FunderReadinessRow_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
