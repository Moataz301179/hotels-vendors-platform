-- STAGED, NOT APPLIED. For a reviewed Prisma migration after hv_ccp_additions.prisma is merged.
ALTER TABLE "HvCcpFundingTerms" ADD CONSTRAINT hv_ccp_funded_requires_verified_eta
  CHECK ("funderTag" IS NULL OR ("funderTag" = 'INVOLIV' AND "etaTaxUuid" IS NOT NULL AND "etaVerifiedAt" IS NOT NULL));

ALTER TABLE "SolverRun" ADD CONSTRAINT hv_ccp_approval_all_or_none
  CHECK (
    ("approvedBy" IS NULL AND "approvedAt" IS NULL AND "summaryShownAt" IS NULL AND "summarySha256" IS NULL)
    OR ("approvedBy" IS NOT NULL AND "approvedAt" IS NOT NULL AND "summaryShownAt" IS NOT NULL
        AND "summarySha256" IS NOT NULL AND "summaryShownAt" <= "approvedAt" AND "certificateVerdict" = 'PASS')
  );
