-- Move 3b: recorded exchange rates, inflation index, should-cost baselines and
-- the property's revenue currency. Additive only: three new tables and one
-- nullable column; no existing row is rewritten.
CREATE TABLE "RequirementFxRate" (
    "tenantId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "fromCurrency" TEXT NOT NULL,
    "toCurrency" TEXT NOT NULL,
    "asOfDay" DATE NOT NULL,
    "rate" DECIMAL(18,8) NOT NULL,
    "source" TEXT,
    CONSTRAINT "RequirementFxRate_pkey" PRIMARY KEY ("tenantId","propertyId","fromCurrency","toCurrency","asOfDay")
);

CREATE TABLE "RequirementInflationIndex" (
    "tenantId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "asOfDay" DATE NOT NULL,
    "annualRate" DECIMAL(9,6) NOT NULL,
    "source" TEXT,
    CONSTRAINT "RequirementInflationIndex_pkey" PRIMARY KEY ("tenantId","propertyId","asOfDay")
);

CREATE TABLE "RequirementShouldCost" (
    "tenantId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "asOfDay" DATE NOT NULL,
    "unitCost" DECIMAL(16,4) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "source" TEXT,
    CONSTRAINT "RequirementShouldCost_pkey" PRIMARY KEY ("tenantId","propertyId","productId","asOfDay")
);

ALTER TABLE "Property" ADD COLUMN "revenueCurrency" VARCHAR(3);

ALTER TABLE "RequirementFxRate" ADD CONSTRAINT "RequirementFxRate_tenantId_propertyId_fkey" FOREIGN KEY ("tenantId", "propertyId") REFERENCES "Property"("tenantId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RequirementInflationIndex" ADD CONSTRAINT "RequirementInflationIndex_tenantId_propertyId_fkey" FOREIGN KEY ("tenantId", "propertyId") REFERENCES "Property"("tenantId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RequirementShouldCost" ADD CONSTRAINT "RequirementShouldCost_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RequirementShouldCost" ADD CONSTRAINT "RequirementShouldCost_tenantId_propertyId_fkey" FOREIGN KEY ("tenantId", "propertyId") REFERENCES "Property"("tenantId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RequirementFxRate" ADD CHECK ("rate" > 0);
ALTER TABLE "RequirementInflationIndex" ADD CHECK ("annualRate" >= 0);
ALTER TABLE "RequirementShouldCost" ADD CHECK ("unitCost" >= 0);
