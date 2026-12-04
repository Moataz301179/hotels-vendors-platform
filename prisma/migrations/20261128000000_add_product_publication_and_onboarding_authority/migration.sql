-- Product publication lifecycle
ALTER TYPE "ProductStatus" ADD VALUE IF NOT EXISTS 'DRAFT';
ALTER TYPE "ProductStatus" ADD VALUE IF NOT EXISTS 'PENDING_REVIEW';

ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "publicationStatus" TEXT NOT NULL DEFAULT 'PRIVATE_DRAFT';
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "isPublicReady" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "publishedAt" TIMESTAMP(3);
ALTER TABLE "Product" ALTER COLUMN "status" SET DEFAULT 'DRAFT';

-- Backfill: legacy ACTIVE products with valid name, category, and image become ACTIVE+public-ready
UPDATE "Product"
SET "isPublicReady" = true,
    "publicationStatus" = 'PUBLISHED',
    "publishedAt" = COALESCE("publishedAt", "updatedAt", "createdAt")
WHERE "status" = 'ACTIVE'
  AND "name" IS NOT NULL AND BTRIM("name") <> ''
  AND "categoryId" IS NOT NULL
  AND "imageUrl" IS NOT NULL AND BTRIM("imageUrl") <> '';

-- Backfill: incomplete legacy ACTIVE products go to PENDING_REVIEW
UPDATE "Product"
SET "status" = 'PENDING_REVIEW',
    "isPublicReady" = false,
    "publicationStatus" = 'PENDING_REVIEW',
    "publishedAt" = NULL
WHERE "status" = 'ACTIVE'
  AND (
    "name" IS NULL OR BTRIM("name") = ''
    OR "categoryId" IS NULL
    OR "imageUrl" IS NULL OR BTRIM("imageUrl") = ''
  );

-- Onboarding authority/eligibility
ALTER TYPE "OnboardingStatus" ADD VALUE IF NOT EXISTS 'DOCS_PENDING_SIGN_OFF';
ALTER TYPE "OnboardingStatus" ADD VALUE IF NOT EXISTS 'ACTIVE_ELIGIBLE';

ALTER TABLE "OnboardingProgress" ADD COLUMN IF NOT EXISTS "stepState" JSONB;
ALTER TABLE "OnboardingProgress" ADD COLUMN IF NOT EXISTS "authoritySignedAt" TIMESTAMP(3);
ALTER TABLE "OnboardingProgress" ADD COLUMN IF NOT EXISTS "authoritySignedBy" TEXT;
ALTER TABLE "OnboardingProgress" ADD COLUMN IF NOT EXISTS "authorityReceiptId" TEXT;
ALTER TABLE "OnboardingProgress" ADD COLUMN IF NOT EXISTS "eligibilityStatus" TEXT;

CREATE TABLE IF NOT EXISTS "AuthorityReceipt" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "onboardingProgressId" TEXT NOT NULL,
  "role" TEXT NOT NULL,
  "documentHash" TEXT NOT NULL,
  "signatureEvidence" JSONB NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "signedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuthorityReceipt_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "AuthorityReceipt_tenantId_idx" ON "AuthorityReceipt"("tenantId");
CREATE INDEX IF NOT EXISTS "AuthorityReceipt_userId_idx" ON "AuthorityReceipt"("userId");
CREATE INDEX IF NOT EXISTS "AuthorityReceipt_onboardingProgressId_idx" ON "AuthorityReceipt"("onboardingProgressId");

DO $$ BEGIN
  ALTER TABLE "AuthorityReceipt" ADD CONSTRAINT "AuthorityReceipt_tenantId_fkey"
    FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "AuthorityReceipt" ADD CONSTRAINT "AuthorityReceipt_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "AuthorityReceipt" ADD CONSTRAINT "AuthorityReceipt_onboardingProgressId_fkey"
    FOREIGN KEY ("onboardingProgressId") REFERENCES "OnboardingProgress"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
