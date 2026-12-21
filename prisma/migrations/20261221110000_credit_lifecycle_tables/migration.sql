-- Credit lifecycle tables were present in prisma/schema.prisma but absent from
-- production migration history. Add the three runtime tables additively before
-- deploying CreditReservation or any route that reads them.

CREATE TABLE IF NOT EXISTS "CreditLine" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "hotelId" TEXT NOT NULL,
  "limit" DECIMAL(14,2) NOT NULL,
  "used" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "validFrom" TIMESTAMP(3) NOT NULL,
  "validTo" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "CreditLine_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CreditLine_tenantId_hotelId_idx" ON "CreditLine"("tenantId", "hotelId");
CREATE INDEX IF NOT EXISTS "CreditLine_hotelId_idx" ON "CreditLine"("hotelId");

CREATE TABLE IF NOT EXISTS "Schedule" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "hotelId" TEXT NOT NULL,
  "invoiceId" TEXT NOT NULL,
  "fundingId" TEXT NOT NULL,
  "scheduleType" TEXT NOT NULL,
  "dueDate" TIMESTAMP(3) NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "interestRate" DECIMAL(5,4) NOT NULL DEFAULT 0,
  "paidAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "Schedule_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "Schedule_tenantId_status_dueDate_idx" ON "Schedule"("tenantId", "status", "dueDate");
CREATE INDEX IF NOT EXISTS "Schedule_hotelId_dueDate_idx" ON "Schedule"("hotelId", "dueDate");
CREATE INDEX IF NOT EXISTS "Schedule_invoiceId_idx" ON "Schedule"("invoiceId");
CREATE INDEX IF NOT EXISTS "Schedule_fundingId_idx" ON "Schedule"("fundingId");

CREATE TABLE IF NOT EXISTS "PaymentAllocation" (
  "id" TEXT NOT NULL,
  "paymentId" TEXT NOT NULL,
  "scheduleId" TEXT NOT NULL,
  "allocationType" TEXT NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "allocatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PaymentAllocation_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "PaymentAllocation_paymentId_idx" ON "PaymentAllocation"("paymentId");
CREATE INDEX IF NOT EXISTS "PaymentAllocation_scheduleId_idx" ON "PaymentAllocation"("scheduleId");
