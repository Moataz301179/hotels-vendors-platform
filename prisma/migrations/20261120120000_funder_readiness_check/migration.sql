-- Referral-only readiness checklist for an introduction to a licensed funder.
-- Records self-declared eligibility answers, readiness verdict, consent link
-- and the manual referral lifecycle. HotelsVendors never records a credit
-- decision here; the licensed funder owns underwriting, limits and approval.
-- Every funder-owned outcome is member-reported or staff-recorded.

-- Add FunderReadinessCheck to EntityName.
ALTER TYPE "EntityName" ADD VALUE IF NOT EXISTS 'FUNDER_READINESS';

CREATE TABLE "FunderReadinessCheck" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "platformRole" "PlatformRole" NOT NULL,
    "route" TEXT NOT NULL,
    "checklistVersion" TEXT NOT NULL DEFAULT 'v1',
    "egyptianBusiness" BOOLEAN NOT NULL,
    "etaEnrolled" BOOLEAN NOT NULL,
    "etaFirstInvoiceAt" TIMESTAMP(3),
    "etaSalesT12M" DECIMAL(14,2),
    "verdict" TEXT NOT NULL DEFAULT 'NOT_YET',
    "verdictReasons" TEXT NOT NULL DEFAULT '[]',
    "consentRecordId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'CHECKLIST_STARTED',
    "handedOffAt" TIMESTAMP(3),
    "memberConfirmedAt" TIMESTAMP(3),
    "memberReference" TEXT,
    "resultStatus" TEXT,
    "resultNote" TEXT,
    "resultRecordedAt" TIMESTAMP(3),
    "resultRecordedBy" TEXT,
    "verifiedOnboardingAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "FunderReadinessCheck_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "FunderReadinessCheck_uuid_key" ON "FunderReadinessCheck"("uuid");

CREATE INDEX "FunderReadinessCheck_tenantId_status_idx" ON "FunderReadinessCheck"("tenantId", "status");

CREATE INDEX "FunderReadinessCheck_tenantId_platformRole_idx" ON "FunderReadinessCheck"("tenantId", "platformRole");

CREATE INDEX "FunderReadinessCheck_userId_route_idx" ON "FunderReadinessCheck"("userId", "route");

CREATE INDEX "FunderReadinessCheck_verifiedOnboardingAt_idx" ON "FunderReadinessCheck"("verifiedOnboardingAt");

CREATE INDEX "FunderReadinessCheck_deleted_idx" ON "FunderReadinessCheck"("deletedAt");

ALTER TABLE "FunderReadinessCheck" ADD CONSTRAINT "FunderReadinessCheck_consentRecordId_fkey" FOREIGN KEY ("consentRecordId") REFERENCES "ConsentRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "FunderReadinessCheck" ADD CONSTRAINT "FunderReadinessCheck_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FunderReadinessCheck" ADD CONSTRAINT "FunderReadinessCheck_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
