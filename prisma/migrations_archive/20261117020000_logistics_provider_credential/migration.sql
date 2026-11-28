-- CreateTable
CREATE TABLE "LogisticsProviderCredential" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "credentialsRef" TEXT NOT NULL,
  "connectedAt" TIMESTAMP(3),
  "verifiedBy" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "uuid" UUID DEFAULT gen_random_uuid(),
  "deletedAt" TIMESTAMP(3),

  CONSTRAINT "LogisticsProviderCredential_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LogisticsProviderCredential_tenantId_providerId_key" ON "LogisticsProviderCredential"("tenantId", "providerId");

-- CreateIndex
CREATE INDEX "LogisticsProviderCredential_tenantId_idx" ON "LogisticsProviderCredential"("tenantId");
