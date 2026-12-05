-- Supplier accepted funder workflow.
-- Idempotent by design: the schema in this estate comes from prisma db push, so
-- the enum value, columns, type, table and indexes may already exist.
-- Existing orders retain their current status. No row is reclassified.
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'SUPPLIER_ACCEPTED';

ALTER TABLE "Order"
  ADD COLUMN IF NOT EXISTS "paymentGuaranteeReference" TEXT,
  ADD COLUMN IF NOT EXISTS "paymentGuaranteeFunderId" TEXT,
  ADD COLUMN IF NOT EXISTS "supplierAcceptedById" TEXT,
  ADD COLUMN IF NOT EXISTS "supplierAcceptedAt" TIMESTAMP(3);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'OrderFunderAssignmentStatus') THEN
    CREATE TYPE "OrderFunderAssignmentStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS "OrderFunderAssignment" (
  "id" TEXT PRIMARY KEY,
  "orderId" TEXT NOT NULL REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "tenantId" TEXT NOT NULL,
  "factoringCompanyId" TEXT NOT NULL REFERENCES "FactoringCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "selectedById" TEXT NOT NULL,
  "selectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "status" "OrderFunderAssignmentStatus" NOT NULL DEFAULT 'PENDING',
  "funderReference" TEXT,
  "decidedById" TEXT,
  "decidedAt" TIMESTAMP(3),
  "declineReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "funder_reference_required_on_accept" CHECK (
    "status" <> 'ACCEPTED' OR NULLIF(TRIM("funderReference"), '') IS NOT NULL
  )
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE t.relname = 'OrderFunderAssignment' AND c.conname = 'funder_reference_required_on_accept'
  ) THEN
    ALTER TABLE "OrderFunderAssignment" ADD CONSTRAINT "funder_reference_required_on_accept" CHECK (
      "status" <> 'ACCEPTED' OR NULLIF(TRIM("funderReference"), '') IS NOT NULL
    );
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS "OrderFunderAssignment_orderId_status_idx" ON "OrderFunderAssignment"("orderId", "status");
CREATE INDEX IF NOT EXISTS "OrderFunderAssignment_tenantId_factoringCompanyId_status_idx" ON "OrderFunderAssignment"("tenantId", "factoringCompanyId", "status");
