-- Additive Accounts Payable lifecycle record (links Invoice + accepted GRN value).
-- New table + new enum only; no existing table or column is altered.
CREATE TYPE "PayableStatus" AS ENUM ('PENDING_APPROVAL', 'APPROVED', 'ON_HOLD', 'PARTIALLY_PAID', 'PAID', 'CANCELLED');

CREATE TABLE "Payable" (
    "id" TEXT NOT NULL,
    "uuid" UUID DEFAULT gen_random_uuid(),
    "tenantId" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "invoiceSubtotal" DECIMAL(12,2) NOT NULL,
    "invoiceTax" DECIMAL(12,2) NOT NULL,
    "invoiceTotal" DECIMAL(12,2) NOT NULL,
    "acceptedGrnValue" DECIMAL(12,2),
    "approvedAmount" DECIMAL(12,2),
    "creditNoteAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "paidAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "status" "PayableStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
    "validationStatus" TEXT NOT NULL DEFAULT 'VALIDATED',
    "discrepancyReason" TEXT,
    "approvalNote" TEXT,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "dueDate" TIMESTAMP(3),
    "idempotencyKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "Payable_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Payable_invoiceId_key" ON "Payable"("invoiceId");
CREATE UNIQUE INDEX "Payable_uuid_key" ON "Payable"("uuid");
CREATE INDEX "Payable_tenantId_status_idx" ON "Payable"("tenantId", "status");
CREATE INDEX "Payable_tenantId_hotelId_idx" ON "Payable"("tenantId", "hotelId");
CREATE INDEX "Payable_tenantId_supplierId_idx" ON "Payable"("tenantId", "supplierId");
CREATE INDEX "Payable_orderId_idx" ON "Payable"("orderId");
