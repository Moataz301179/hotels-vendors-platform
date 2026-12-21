-- Durable per-order credit commitments.
--
-- CreditLine remains the facility-period balance. This table is the idempotency
-- boundary that records which order owns each commitment and which portion has
-- been released. The unique orderId prevents retries from double-reserving.
-- Additive and safe to apply after the existing credit-line and order tables.

CREATE TABLE IF NOT EXISTS "CreditReservation" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "hotelId" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "creditLineId" TEXT NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "releasedAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "reservedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "releasedAt" TIMESTAMP(3),
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CreditReservation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CreditReservation_orderId_key"
  ON "CreditReservation"("orderId");
CREATE INDEX IF NOT EXISTS "CreditReservation_tenantId_hotelId_status_idx"
  ON "CreditReservation"("tenantId", "hotelId", "status");
CREATE INDEX IF NOT EXISTS "CreditReservation_creditLineId_idx"
  ON "CreditReservation"("creditLineId");
