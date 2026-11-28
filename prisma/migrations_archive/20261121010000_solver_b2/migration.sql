-- Solver Layer — Batch 2.
-- Adds the supplier-neutral publisher matrix row. The table carries no supplier
-- or hotel identity, no source URL and no ETA UUID/tax id: suppliers appear only
-- as anonymous stable keys. `rowHash` is the idempotency backstop and the
-- (tenantId, dnaCategory, productKey) unique constraint makes an offer serial
-- unique per (tenant, category, product). Capacity/cost are internal-only.

CREATE TABLE "PublisherItem" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "publisherSlug" TEXT NOT NULL,
    "supplierKey" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productSku" TEXT NOT NULL,
    "dnaCategory" TEXT NOT NULL,
    "productCategory" TEXT NOT NULL,
    "productKey" TEXT NOT NULL,
    "capacity" INTEGER,
    "cost" DECIMAL(12,2),
    "etaCleared" BOOLEAN NOT NULL DEFAULT false,
    "rowHash" TEXT NOT NULL,
    "offerSerial" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublisherItem_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PublisherItem_rowHash_key" ON "PublisherItem"("rowHash");
CREATE UNIQUE INDEX "PublisherItem_tenantId_rowHash_key" ON "PublisherItem"("tenantId", "rowHash");
CREATE UNIQUE INDEX "PublisherItem_tenantId_dnaCategory_productKey_key" ON "PublisherItem"("tenantId", "dnaCategory", "productKey");
CREATE INDEX "PublisherItem_tenantId_publisherSlug_idx" ON "PublisherItem"("tenantId", "publisherSlug");
CREATE INDEX "PublisherItem_tenantId_dnaCategory_idx" ON "PublisherItem"("tenantId", "dnaCategory");

ALTER TABLE "PublisherItem" ADD CONSTRAINT "PublisherItem_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
