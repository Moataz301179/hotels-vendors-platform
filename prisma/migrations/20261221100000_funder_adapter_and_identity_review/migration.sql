-- Provider-neutral funder integration configuration and an audited
-- identity conflict queue. Additive only. No credential values are stored
-- in this table. The credentialRef points to a server-side secret entry.

CREATE TABLE IF NOT EXISTS "FunderIntegrationConfig" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "providerKey" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "adapterType" TEXT NOT NULL DEFAULT 'REST_API',
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "credentialRef" TEXT,
  "apiBaseUrl" TEXT,
  "webhookPath" TEXT,
  "capabilities" JSONB NOT NULL DEFAULT '[]',
  "referralOnly" BOOLEAN NOT NULL DEFAULT false,
  "lastVerifiedAt" TIMESTAMP(3),
  "lastError" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "FunderIntegrationConfig_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "FunderIntegrationConfig_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "FunderIntegrationConfig_tenantId_providerKey_key"
  ON "FunderIntegrationConfig"("tenantId", "providerKey");
CREATE INDEX IF NOT EXISTS "FunderIntegrationConfig_tenantId_status_idx"
  ON "FunderIntegrationConfig"("tenantId", "status");
CREATE INDEX IF NOT EXISTS "FunderIntegrationConfig_providerKey_idx"
  ON "FunderIntegrationConfig"("providerKey");

CREATE TABLE IF NOT EXISTS "IdentityConflictReview" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT,
  "userId" TEXT,
  "clerkUserId" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "requestedRole" TEXT NOT NULL,
  "existingRole" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
  "reason" TEXT NOT NULL DEFAULT 'SIGNUP_ROLE_CONFLICT',
  "requestedMetadata" JSONB,
  "reviewedById" TEXT,
  "reviewedAt" TIMESTAMP(3),
  "resolutionNote" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "IdentityConflictReview_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "IdentityConflictReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "IdentityConflictReview_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "IdentityConflictReview_status_createdAt_idx"
  ON "IdentityConflictReview"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "IdentityConflictReview_clerkUserId_idx"
  ON "IdentityConflictReview"("clerkUserId");
CREATE INDEX IF NOT EXISTS "IdentityConflictReview_email_idx"
  ON "IdentityConflictReview"("email");

ALTER TYPE "ActionType" ADD VALUE IF NOT EXISTS 'IDENTITY_CONFLICT_REVIEW';

ALTER TABLE "FunderReadinessCheck"
  ADD COLUMN IF NOT EXISTS "providerKey" TEXT NOT NULL DEFAULT 'oliv';
CREATE INDEX IF NOT EXISTS "FunderReadinessCheck_providerKey_verifiedOnboardingAt_idx"
  ON "FunderReadinessCheck"("providerKey", "verifiedOnboardingAt");
