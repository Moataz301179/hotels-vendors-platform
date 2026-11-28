-- Additive shadow invoice-matching tables. No existing tables altered.
CREATE TABLE "InvoiceLine" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "expiryDate" TIMESTAMP(3),
    "etaStatus" TEXT,
    "etaUuid" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "InvoiceLine_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "InvoiceMatch" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SHADOW',
    "passed" BOOLEAN NOT NULL DEFAULT false,
    "blockedOrders" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "InvoiceMatch_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MatchException" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "poValue" TEXT NOT NULL,
    "grnValue" TEXT NOT NULL,
    "invoiceValue" TEXT NOT NULL,
    "diff" DECIMAL(14,4) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "MatchException_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "InvoiceLine_invoiceId_idx" ON "InvoiceLine"("invoiceId");
CREATE INDEX "InvoiceLine_tenantId_idx" ON "InvoiceLine"("tenantId");
CREATE INDEX "InvoiceLine_orderId_idx" ON "InvoiceLine"("orderId");
CREATE INDEX "InvoiceLine_productId_idx" ON "InvoiceLine"("productId");
CREATE INDEX "InvoiceLine_deletedAt_idx" ON "InvoiceLine"("deletedAt");

CREATE INDEX "InvoiceMatch_invoiceId_idx" ON "InvoiceMatch"("invoiceId");
CREATE INDEX "InvoiceMatch_tenantId_idx" ON "InvoiceMatch"("tenantId");
CREATE INDEX "InvoiceMatch_status_idx" ON "InvoiceMatch"("status");
CREATE INDEX "InvoiceMatch_deletedAt_idx" ON "InvoiceMatch"("deletedAt");

CREATE INDEX "MatchException_matchId_idx" ON "MatchException"("matchId");
CREATE INDEX "MatchException_invoiceId_idx" ON "MatchException"("invoiceId");
CREATE INDEX "MatchException_tenantId_idx" ON "MatchException"("tenantId");
CREATE INDEX "MatchException_orderId_idx" ON "MatchException"("orderId");
CREATE INDEX "MatchException_status_idx" ON "MatchException"("status");
CREATE INDEX "MatchException_deletedAt_idx" ON "MatchException"("deletedAt");

ALTER TABLE "InvoiceLine" ADD CONSTRAINT "InvoiceLine_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InvoiceLine" ADD CONSTRAINT "InvoiceLine_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "InvoiceMatch" ADD CONSTRAINT "InvoiceMatch_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InvoiceMatch" ADD CONSTRAINT "InvoiceMatch_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MatchException" ADD CONSTRAINT "MatchException_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "InvoiceMatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MatchException" ADD CONSTRAINT "MatchException_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MatchException" ADD CONSTRAINT "MatchException_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
