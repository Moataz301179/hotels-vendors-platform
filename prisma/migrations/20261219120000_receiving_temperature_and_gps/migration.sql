-- Receiving evidence is additive. Batch and expiry already exist on GrnLineItem.
BEGIN;

ALTER TABLE "GoodsReceiptNote"
  ADD COLUMN IF NOT EXISTS "ambientTemperatureC" double precision,
  ADD COLUMN IF NOT EXISTS "receivedLatitude" double precision,
  ADD COLUMN IF NOT EXISTS "receivedLongitude" double precision,
  ADD COLUMN IF NOT EXISTS "receivedLocationAccuracyM" double precision,
  ADD COLUMN IF NOT EXISTS "receivedLocationAt" timestamp(3);

ALTER TABLE "GrnLineItem"
  ADD COLUMN IF NOT EXISTS "temperatureC" double precision;

COMMIT;
