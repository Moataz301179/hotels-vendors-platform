-- Funding applications are recorded before a funder is assigned.
ALTER TABLE "CreditFacility" ALTER COLUMN "factoringCompanyId" DROP NOT NULL;
