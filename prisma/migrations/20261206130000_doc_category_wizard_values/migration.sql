-- The schema has carried these DocCategory values for a while but production
-- never received them, so document.create() on the supplier evidence route
-- failed with an invalid enum value. Add whatever is missing; idempotent.
ALTER TYPE "DocCategory" ADD VALUE IF NOT EXISTS 'INVENTORY_COUNT';
ALTER TYPE "DocCategory" ADD VALUE IF NOT EXISTS 'GRN_PDF';
ALTER TYPE "DocCategory" ADD VALUE IF NOT EXISTS 'INVOICE_SCAN';
ALTER TYPE "DocCategory" ADD VALUE IF NOT EXISTS 'FUNDING_AGREEMENT';
ALTER TYPE "DocCategory" ADD VALUE IF NOT EXISTS 'SCHEDULE_AGREEMENT';
ALTER TYPE "DocCategory" ADD VALUE IF NOT EXISTS 'DISCLOSURE_DOC';
ALTER TYPE "DocCategory" ADD VALUE IF NOT EXISTS 'CONSENT_SIGNED';
