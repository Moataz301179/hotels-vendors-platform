CREATE TYPE "HvFunderVerificationStatus" AS ENUM ('UNVERIFIED', 'VERIFIED', 'REVOKED_BY_HV');
CREATE TABLE "FunderNetworkLicence" (
  "funderId" TEXT PRIMARY KEY REFERENCES "FactoringCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "fraLegalNameAr" TEXT NOT NULL,
  "fraLegalNameEn" TEXT,
  "fraLicenceNumber" INTEGER,
  "fraLicensedActivity" TEXT NOT NULL,
  "fraLicenceDate" TIMESTAMP(3),
  "fraCompanyNumber" TEXT,
  "fraSourceUrl" TEXT,
  "fraDecisionNumber" TEXT,
  "fraDecisionYear" INTEGER,
  "hvVerifiedBy" TEXT,
  "hvVerifiedOn" TIMESTAMP(3),
  "hvRecheckDue" TIMESTAMP(3),
  "hvStatus" "HvFunderVerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "verified_requires_evidence" CHECK (
    "hvStatus" <> 'VERIFIED' OR (
      NULLIF(TRIM("fraLegalNameAr"), '') IS NOT NULL AND
      "fraLicenceNumber" IS NOT NULL AND "fraLicenceNumber" > 0 AND
      "fraLicensedActivity" = 'FACTORING' AND
      "fraLicenceDate" IS NOT NULL AND NULLIF(TRIM("fraSourceUrl"), '') IS NOT NULL AND
      NULLIF(TRIM("hvVerifiedBy"), '') IS NOT NULL AND "hvVerifiedOn" IS NOT NULL AND
      "hvRecheckDue" IS NOT NULL AND "fraLicenceDate" <= "hvVerifiedOn" AND
      "hvRecheckDue" > "hvVerifiedOn"
    )
  )
);
-- Deliberately no backfill: existing and seeded funders remain unverified.
