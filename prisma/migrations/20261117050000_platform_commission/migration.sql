-- CreateTable
CREATE TABLE "PlatformCommission" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "supplierId" TEXT NOT NULL,
  "grossAmount" DECIMAL(12,2) NOT NULL,
  "rate" DECIMAL(6,4) NOT NULL,
  "commission" DECIMAL(12,2) NOT NULL,
  "netAmount" DECIMAL(12,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'EGP',
  "basis" TEXT NOT NULL DEFAULT 'MARKETPLACE_ORDER_CONFIRMATION',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "uuid" UUID DEFAULT gen_random_uuid(),
  "deletedAt" TIMESTAMP(3),

  CONSTRAINT "PlatformCommission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlatformCommission_orderId_key" ON "PlatformCommission"("orderId");

-- CreateIndex
CREATE INDEX "PlatformCommission_tenantId_supplierId_idx" ON "PlatformCommission"("tenantId", "supplierId");
