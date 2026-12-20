-- Additive receiving-completeness columns: batch/expiry (already exists on GrnLineItem but
-- this pass also adds per-line cold-chain reading), header-level temp + GPS stamp on GRN,
-- and a WastageRecord table with reason enum. Nothing destructive.

BEGIN;

ALTER TABLE "GoodsReceiptNote"
  ADD COLUMN IF NOT EXISTS "ambientTemperatureC" double precision,
  ADD COLUMN IF NOT EXISTS "receivedLatitude" double precision,
  ADD COLUMN IF NOT EXISTS "receivedLongitude" double precision,
  ADD COLUMN IF NOT EXISTS "receivedLocationAccuracyM" double precision,
  ADD COLUMN IF NOT EXISTS "receivedLocationAt" timestamp(3);

ALTER TABLE "GrnLineItem"
  ADD COLUMN IF NOT EXISTS "temperatureC" double precision;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'WastageReason') THEN
    CREATE TYPE "WastageReason" AS ENUM ('SPOILAGE','EXPIRED','BREAKAGE','QUALITY','OVERPRODUCTION','CONTAMINATION','OTHER');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "WastageRecord" (
  "id"             text         NOT NULL,
  "tenantId"       text         NOT NULL,
  "hotelId"        text         NOT NULL,
  "productId"      text         NOT NULL,
  "quantity"       numeric(14,2) NOT NULL,
  "unitOfMeasure"  text         NOT NULL DEFAULT 'piece',
  "reason"         "WastageReason" NOT NULL,
  "notes"          text,
  "photoFileId"    text,
  "capturedAt"     timestamp(3) NOT NULL,
  "submittedById"  text         NOT NULL,
  "reviewedById"   text,
  "reviewedAt"     timestamp(3),
  "status"         text         NOT NULL DEFAULT 'PENDING',
  "createdAt"      timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"      timestamp(3) NOT NULL,
  "deletedAt"      timestamp(3),
  CONSTRAINT "WastageRecord_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "WastageRecord_tenantId_capturedAt_idx" ON "WastageRecord"("tenantId","capturedAt");
CREATE INDEX IF NOT EXISTS "WastageRecord_productId_idx"           ON "WastageRecord"("productId");
CREATE INDEX IF NOT EXISTS "WastageRecord_status_idx"              ON "WastageRecord"("status");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'WastageRecord_productId_fkey') THEN
    ALTER TABLE "WastageRecord"
      ADD CONSTRAINT "WastageRecord_productId_fkey"
      FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'WastageRecord_tenantId_fkey') THEN
    ALTER TABLE "WastageRecord"
      ADD CONSTRAINT "WastageRecord_tenantId_fkey"
      FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'WastageRecord_hotelId_fkey') THEN
    ALTER TABLE "WastageRecord"
      ADD CONSTRAINT "WastageRecord_hotelId_fkey"
      FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

COMMIT;
