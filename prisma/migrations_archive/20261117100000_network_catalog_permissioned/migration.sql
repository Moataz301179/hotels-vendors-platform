CREATE TABLE "NetworkSource" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'PARTNER_PLATFORM',
  "contactEmail" TEXT,
  "permissionStatus" TEXT NOT NULL DEFAULT 'PERMISSION_PENDING',
  "permissionEvidenceUrl" TEXT,
  "agreementNote" TEXT,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "uuid" UUID DEFAULT gen_random_uuid(),
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "NetworkSource_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "NetworkSource_name_key" ON "NetworkSource"("name");
CREATE INDEX "NetworkSource_permissionStatus_idx" ON "NetworkSource"("permissionStatus");

CREATE TABLE "NetworkCatalogItem" (
  "id" TEXT NOT NULL,
  "sourceId" TEXT NOT NULL,
  "brand" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "category" TEXT NOT NULL,
  "unit" TEXT NOT NULL DEFAULT 'piece',
  "unitPrice" DECIMAL(12,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'EGP',
  "leadTimeDays" INTEGER,
  "deliveryZones" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "images" JSONB,
  "spec" JSONB,
  "validUntil" TIMESTAMP(3),
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "uuid" UUID DEFAULT gen_random_uuid(),
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "NetworkCatalogItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "NetworkCatalogItem_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "NetworkSource"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "NetworkCatalogItem_sourceId_idx" ON "NetworkCatalogItem"("sourceId");
CREATE INDEX "NetworkCatalogItem_name_idx" ON "NetworkCatalogItem"("name");
CREATE INDEX "NetworkCatalogItem_category_idx" ON "NetworkCatalogItem"("category");
