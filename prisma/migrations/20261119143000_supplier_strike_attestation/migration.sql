-- Supplier quality: strikes + attestation
ALTER TABLE "Supplier"
  ADD COLUMN IF NOT EXISTS "strikeCount" INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "strikeReason" TEXT,
  ADD COLUMN IF NOT EXISTS "attestation" TEXT;