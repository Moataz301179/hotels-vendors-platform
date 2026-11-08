-- Tenant ownership for catalogue intake. Legacy rows are deliberately marked
-- unscoped and are not returned by any tenant-scoped application query.
ALTER TABLE "CatalogImportBatch" ADD COLUMN "tenantId" TEXT;
UPDATE "CatalogImportBatch" batch
SET "tenantId" = COALESCE(
  (SELECT "tenantId" FROM "User" WHERE "id" = batch."submittedById"),
  '__legacy_unscoped__'
);
ALTER TABLE "CatalogImportBatch" ALTER COLUMN "tenantId" SET NOT NULL;

ALTER TABLE "CatalogStagingItem" ADD COLUMN "tenantId" TEXT;
UPDATE "CatalogStagingItem" item
SET "tenantId" = COALESCE(
  (SELECT batch."tenantId" FROM "CatalogImportBatch" batch WHERE batch."id" = item."importBatchId"),
  '__legacy_unscoped__'
);
ALTER TABLE "CatalogStagingItem" ALTER COLUMN "tenantId" SET NOT NULL;

DROP INDEX IF EXISTS "CatalogImportBatch_sourceChecksum_key";
CREATE UNIQUE INDEX "CatalogImportBatch_tenantId_sourceChecksum_key"
  ON "CatalogImportBatch"("tenantId", "sourceChecksum");
CREATE INDEX "CatalogImportBatch_tenantId_status_createdAt_idx"
  ON "CatalogImportBatch"("tenantId", "status", "createdAt");
CREATE INDEX "CatalogStagingItem_tenantId_status_sourceObservedAt_idx"
  ON "CatalogStagingItem"("tenantId", "status", "sourceObservedAt");

CREATE TABLE "RequirementCart" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RequirementCart_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RequirementCartItem" (
  "id" TEXT NOT NULL,
  "cartId" TEXT NOT NULL,
  "catalogReferenceId" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "idempotencyKey" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RequirementCartItem_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RequirementCart_tenantId_userId_key"
  ON "RequirementCart"("tenantId", "userId");
CREATE INDEX "RequirementCart_tenantId_updatedAt_idx"
  ON "RequirementCart"("tenantId", "updatedAt");
CREATE UNIQUE INDEX "RequirementCartItem_cartId_catalogReferenceId_key"
  ON "RequirementCartItem"("cartId", "catalogReferenceId");
CREATE INDEX "RequirementCartItem_catalogReferenceId_idx"
  ON "RequirementCartItem"("catalogReferenceId");
ALTER TABLE "RequirementCartItem" ADD CONSTRAINT "RequirementCartItem_cartId_fkey"
  FOREIGN KEY ("cartId") REFERENCES "RequirementCart"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RequirementCartItem" ADD CONSTRAINT "RequirementCartItem_quantity_check"
  CHECK ("quantity" > 0 AND "quantity" <= 1000000);
