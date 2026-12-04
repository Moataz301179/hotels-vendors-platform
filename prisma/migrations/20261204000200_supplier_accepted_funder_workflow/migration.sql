ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'SUPPLIER_ACCEPTED';

ALTER TABLE "Order"
  ADD COLUMN "paymentGuaranteeReference" TEXT,
  ADD COLUMN "paymentGuaranteeFunderId" TEXT,
  ADD COLUMN "supplierAcceptedById" TEXT,
  ADD COLUMN "supplierAcceptedAt" TIMESTAMP(3);

CREATE TYPE "OrderFunderAssignmentStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');

CREATE TABLE "OrderFunderAssignment" (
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

CREATE INDEX "OrderFunderAssignment_orderId_status_idx" ON "OrderFunderAssignment"("orderId", "status");
CREATE INDEX "OrderFunderAssignment_tenantId_factoringCompanyId_status_idx" ON "OrderFunderAssignment"("tenantId", "factoringCompanyId", "status");

-- Existing orders retain their current status. No row is reclassified.
