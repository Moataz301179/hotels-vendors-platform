-- Add Terms and Conditions, Consent Signoffs, Disclosures models
-- Add Disclosure / Document / ConsentSignoff / TermsAndConditions to EntityName.

CREATE TABLE "TermsAndConditions" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "hotelId" TEXT,
  "version" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "titleAr" TEXT,
  "content" TEXT NOT NULL,
  "contentAr" TEXT,
  "htmlContent" TEXT,
  "htmlContentAr" TEXT,
  "effectiveFrom" TIMESTAMP(3) NOT NULL,
  "effectiveTo" TIMESTAMP(3),
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "uuid" TEXT,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "TermsAndConditions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Disclosure" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "hotelId" TEXT,
  "type" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "titleAr" TEXT,
  "content" TEXT NOT NULL,
  "contentAr" TEXT,
  "isSigned" BOOLEAN NOT NULL DEFAULT false,
  "signedBy" TEXT,
  "signedAt" TIMESTAMP(3),
  "relatedEntityType" TEXT,
  "relatedEntityId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "uuid" TEXT,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "Disclosure_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ConsentSignoff" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "hotelId" TEXT,
  "termsAndConditionsId" TEXT NOT NULL,
  "signedBy" TEXT NOT NULL,
  "signedAt" TIMESTAMP(3) NOT NULL,
  "scope" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "uuid" TEXT,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "ConsentSignoff_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "TermsAndConditions" ADD CONSTRAINT "TermsAndConditions_hotel_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TermsAndConditions" ADD CONSTRAINT "TermsAndConditions_tenant_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Disclosure" ADD CONSTRAINT "Disclosure_hotel_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Disclosure" ADD CONSTRAINT "Disclosure_tenant_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ConsentSignoff" ADD CONSTRAINT "ConsentSignoff_termsAndConditionsId_fkey" FOREIGN KEY ("termsAndConditionsId") REFERENCES "TermsAndConditions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ConsentSignoff" ADD CONSTRAINT "ConsentSignoff_hotel_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ConsentSignoff" ADD CONSTRAINT "ConsentSignoff_tenant_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "TermsAndConditions_tenantId_hotelId_version_key" ON "TermsAndConditions"("tenantId", "hotelId", "version");
CREATE INDEX "TermsAndConditions_tenantId_hotelId_status_idx" ON "TermsAndConditions"("tenantId", "hotelId", "status");

CREATE UNIQUE INDEX "ConsentSignoff_tenantId_signedBy_termsAndConditionsId_key" ON "ConsentSignoff"("tenantId", "signedBy", "termsAndConditionsId");
CREATE INDEX "ConsentSignoff_tenantId_status_idx" ON "ConsentSignoff"("tenantId", "status");

CREATE INDEX "Disclosure_tenantId_type_idx" ON "Disclosure"("tenantId", "type");
CREATE INDEX "Disclosure_tenantId_isSigned_idx" ON "Disclosure"("tenantId", "isSigned");

-- EntityName additions for new domain models
ALTER TYPE "EntityName" ADD VALUE IF NOT EXISTS 'CONSENT_SIGNOFF';
ALTER TYPE "EntityName" ADD VALUE IF NOT EXISTS 'TERMS_AND_CONDITIONS';
ALTER TYPE "EntityName" ADD VALUE IF NOT EXISTS 'DISCLOSURE';
ALTER TYPE "EntityName" ADD VALUE IF NOT EXISTS 'DOCUMENT';

-- ActionType additions for consent / disclosure lifecycle events
ALTER TYPE "ActionType" ADD VALUE IF NOT EXISTS 'CONSENT_SIGNED';
ALTER TYPE "ActionType" ADD VALUE IF NOT EXISTS 'CONSENT_WITHDRAWN';
ALTER TYPE "ActionType" ADD VALUE IF NOT EXISTS 'DISCLOSURE_SIGNED';
ALTER TYPE "ActionType" ADD VALUE IF NOT EXISTS 'DISCLOSURE_REVOKED';
ALTER TYPE "ActionType" ADD VALUE IF NOT EXISTS 'SIGNED';
ALTER TYPE "ActionType" ADD VALUE IF NOT EXISTS 'REVOKED';
