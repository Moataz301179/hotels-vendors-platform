-- CreateTable
CREATE TABLE "RequirementOpeningStock" (
    "propertyId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "quantity" DECIMAL(16,4) NOT NULL,

    CONSTRAINT "RequirementOpeningStock_pkey" PRIMARY KEY ("tenantId","propertyId","day","productId")
);

-- CreateTable
CREATE TABLE "RequirementGuestNorm" (
    "propertyId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "guests" INTEGER NOT NULL,
    "perGuest" DECIMAL(16,4) NOT NULL,

    CONSTRAINT "RequirementGuestNorm_pkey" PRIMARY KEY ("tenantId","propertyId","day","productId")
);

-- CreateTable
CREATE TABLE "RequirementBudgetBalance" (
    "propertyId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "asOfDay" DATE NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "currency" TEXT NOT NULL,
    "available" DECIMAL(16,2) NOT NULL,

    CONSTRAINT "RequirementBudgetBalance_pkey" PRIMARY KEY ("tenantId","propertyId","asOfDay","periodStart","currency")
);

-- CreateIndex
CREATE UNIQUE INDEX "Property_tenantId_id_key" ON "Property"("tenantId", "id");

-- AddForeignKey
ALTER TABLE "RequirementOpeningStock" ADD CONSTRAINT "RequirementOpeningStock_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RequirementOpeningStock" ADD CONSTRAINT "RequirementOpeningStock_tenantId_propertyId_fkey" FOREIGN KEY ("tenantId", "propertyId") REFERENCES "Property"("tenantId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RequirementGuestNorm" ADD CONSTRAINT "RequirementGuestNorm_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RequirementGuestNorm" ADD CONSTRAINT "RequirementGuestNorm_tenantId_propertyId_fkey" FOREIGN KEY ("tenantId", "propertyId") REFERENCES "Property"("tenantId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RequirementBudgetBalance" ADD CONSTRAINT "RequirementBudgetBalance_tenantId_propertyId_fkey" FOREIGN KEY ("tenantId", "propertyId") REFERENCES "Property"("tenantId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RequirementOpeningStock" ADD CHECK ("quantity" >= 0);
ALTER TABLE "RequirementGuestNorm" ADD CHECK ("guests" >= 0 AND "perGuest" >= 0);
ALTER TABLE "RequirementBudgetBalance" ADD CHECK ("periodEnd" >= "periodStart");
