-- The four eligibility taps are recorded as the member's own yes/no assertions
-- beside the exact values, so a tap-only answer is never converted into an
-- invented date or amount.
ALTER TABLE "FunderReadinessCheck" ADD COLUMN "etaTenureSixMonths" BOOLEAN;
ALTER TABLE "FunderReadinessCheck" ADD COLUMN "etaSalesFiveMillion" BOOLEAN;

-- Screenshot evidence for a funder referral. The image is written to a private
-- directory outside the web root; this row holds its path and hash, and the only
-- read path is a tenant-scoped route.
CREATE TABLE "FunderEvidenceFile" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "storagePath" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "FunderEvidenceFile_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "FunderEvidenceFile_documentId_key" ON "FunderEvidenceFile"("documentId");
CREATE INDEX "FunderEvidenceFile_tenantId_createdAt_idx" ON "FunderEvidenceFile"("tenantId", "createdAt");
