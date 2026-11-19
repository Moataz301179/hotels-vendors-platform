-- Create model SupplierStock for supplier stock uploads (supplier-scoped, tenant-isolated)

-- CreateTable
CREATE TABLE "SupplierStock" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "productId" TEXT,
    "sku" TEXT NOT NULL,
    "barcode" TEXT,
    "gtin" TEXT,
    "supplierSku" TEXT NOT NULL,
    "unspsc" TEXT,
    "quantity" INTEGER NOT NULL,
    "unitOfMeasure" TEXT NOT NULL,
    "location" TEXT,
    "remarks" TEXT,
    "source" TEXT NOT NULL DEFAULT 'EXCEL',
    "status" TEXT NOT NULL DEFAULT 'VERIFIED',
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierStock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SupplierStock_tenantId_supplierId_idx" ON "SupplierStock"("tenantId", "supplierId");

-- CreateIndex
CREATE INDEX "SupplierStock_tenantId_sku_idx" ON "SupplierStock"("tenantId", "sku");

-- CreateIndex
CREATE INDEX "SupplierStock_deletedAt_idx" ON "SupplierStock"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierStock_tenantId_supplierSku_key" ON "SupplierStock"("tenantId", "supplierSku");

-- AddForeignKey
ALTER TABLE "SupplierStock" ADD CONSTRAINT "SupplierStock_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierStock" ADD CONSTRAINT "SupplierStock_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierStock" ADD CONSTRAINT "SupplierStock_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
