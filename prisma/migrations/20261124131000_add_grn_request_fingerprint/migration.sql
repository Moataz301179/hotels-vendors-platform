-- Add a nullable, versioned request fingerprint for GRN idempotency replay checks.
-- Only fingerprint derivation maps values to their persisted form: falsy
-- optional strings mean NULL, expiryDate is derived from the persisted Date,
-- and rejectionReason uses the validator-trimmed value. Identifiers and stored
-- batch/notes values keep their exact supplied bytes (no trimming). The same
-- derivation runs on create and on replay from the persisted line snapshot.
-- Old rows remain NULL and replay fail-closed; no backfill is performed because
-- persisted fields cannot safely prove exact original request equivalence.
-- This file is authored only; it has NOT been applied to any database.
ALTER TABLE "GoodsReceiptNote"
ADD COLUMN IF NOT EXISTS "requestFingerprint" TEXT;
