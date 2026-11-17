CREATE TABLE "HotelVendorPrice" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "hotelId" TEXT NOT NULL,
  "supplierId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "unitPrice" DECIMAL(12,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'EGP',
  "unitOfMeasure" TEXT,
  "specNote" TEXT,
  "validFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "validUntil" TIMESTAMP(3),
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "uuid" UUID DEFAULT gen_random_uuid(),
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "HotelVendorPrice_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "HotelVendorPrice_hotelId_supplierId_productId_key" ON "HotelVendorPrice"("hotelId","supplierId","productId");
CREATE INDEX "HotelVendorPrice_tenantId_hotelId_idx" ON "HotelVendorPrice"("tenantId","hotelId");
CREATE INDEX "HotelVendorPrice_supplierId_idx" ON "HotelVendorPrice"("supplierId");

CREATE TABLE "HotelApprovedVendor" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "hotelId" TEXT NOT NULL,
  "supplierId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'APPROVED',
  "note" TEXT,
  "approvedBy" TEXT,
  "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "uuid" UUID DEFAULT gen_random_uuid(),
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "HotelApprovedVendor_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "HotelApprovedVendor_hotelId_supplierId_key" ON "HotelApprovedVendor"("hotelId","supplierId");
CREATE INDEX "HotelApprovedVendor_tenantId_hotelId_idx" ON "HotelApprovedVendor"("tenantId","hotelId");
