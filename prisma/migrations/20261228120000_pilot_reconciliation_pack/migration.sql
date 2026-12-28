-- Pilot reconciliation pack: external supplier invoices and their lines, derived
-- exceptions with human verdicts, instrumented queue-open habit events, and the
-- weekly scorecard input. Additive only; no existing table or row is altered.
CREATE TABLE "PilotInvoice" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "supplierName" TEXT NOT NULL,
    "supplierId" TEXT,
    "invoiceNumber" TEXT NOT NULL,
    "invoiceDate" DATE NOT NULL,
    "category" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EGP',
    "subtotal" DECIMAL(14,2),
    "tax" DECIMAL(14,2),
    "total" DECIMAL(14,2) NOT NULL,
    "source" TEXT NOT NULL,
    "sourceReference" TEXT,
    "notes" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "PilotInvoice_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PilotInvoiceLine" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT,
    "quantity" DECIMAL(14,4) NOT NULL,
    "unit" TEXT,
    "unitPrice" DECIMAL(14,4) NOT NULL,
    "lineTotal" DECIMAL(14,2) NOT NULL,
    CONSTRAINT "PilotInvoiceLine_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PilotException" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "refType" TEXT NOT NULL,
    "refId" TEXT NOT NULL,
    "amount" DECIMAL(14,2),
    "currency" TEXT,
    "verdict" TEXT NOT NULL DEFAULT 'OPEN',
    "verdictNote" TEXT,
    "markedById" TEXT,
    "markedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PilotException_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PilotHabitEvent" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'QUEUE_OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PilotHabitEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PilotWeeklyMetric" (
    "tenantId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "week" INTEGER NOT NULL,
    "data" JSONB NOT NULL,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PilotWeeklyMetric_pkey" PRIMARY KEY ("tenantId","propertyId","week")
);

CREATE UNIQUE INDEX "PilotInvoice_tenantId_propertyId_supplierName_invoiceNumber_key" ON "PilotInvoice"("tenantId", "propertyId", "supplierName", "invoiceNumber");
CREATE INDEX "PilotInvoice_tenantId_propertyId_invoiceDate_idx" ON "PilotInvoice"("tenantId", "propertyId", "invoiceDate");
CREATE INDEX "PilotInvoiceLine_invoiceId_idx" ON "PilotInvoiceLine"("invoiceId");
CREATE UNIQUE INDEX "PilotException_tenantId_propertyId_fingerprint_key" ON "PilotException"("tenantId", "propertyId", "fingerprint");
CREATE INDEX "PilotException_tenantId_propertyId_verdict_idx" ON "PilotException"("tenantId", "propertyId", "verdict");
CREATE UNIQUE INDEX "PilotHabitEvent_tenantId_propertyId_userId_day_kind_key" ON "PilotHabitEvent"("tenantId", "propertyId", "userId", "day", "kind");
CREATE INDEX "PilotHabitEvent_tenantId_propertyId_day_idx" ON "PilotHabitEvent"("tenantId", "propertyId", "day");

ALTER TABLE "PilotInvoice" ADD CONSTRAINT "PilotInvoice_tenantId_propertyId_fkey" FOREIGN KEY ("tenantId", "propertyId") REFERENCES "Property"("tenantId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PilotInvoiceLine" ADD CONSTRAINT "PilotInvoiceLine_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "PilotInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PilotException" ADD CONSTRAINT "PilotException_tenantId_propertyId_fkey" FOREIGN KEY ("tenantId", "propertyId") REFERENCES "Property"("tenantId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PilotHabitEvent" ADD CONSTRAINT "PilotHabitEvent_tenantId_propertyId_fkey" FOREIGN KEY ("tenantId", "propertyId") REFERENCES "Property"("tenantId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PilotWeeklyMetric" ADD CONSTRAINT "PilotWeeklyMetric_tenantId_propertyId_fkey" FOREIGN KEY ("tenantId", "propertyId") REFERENCES "Property"("tenantId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PilotInvoice" ADD CHECK ("total" >= 0);
ALTER TABLE "PilotInvoiceLine" ADD CHECK ("quantity" > 0 AND "unitPrice" >= 0 AND "lineTotal" >= 0);
ALTER TABLE "PilotWeeklyMetric" ADD CHECK ("week" >= 1 AND "week" <= 8);
