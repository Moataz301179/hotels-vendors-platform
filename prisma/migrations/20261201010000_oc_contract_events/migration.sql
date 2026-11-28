-- OC-BEGIN: contract events and contract views
CREATE TABLE IF NOT EXISTS "contract_events" (
  "eventId" UUID NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "type" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "hotelOrgId" TEXT NOT NULL,
  "supplierOrgId" TEXT NOT NULL,
  "carrierOrgId" TEXT,
  "actorRole" TEXT NOT NULL,
  "occurredAt" TIMESTAMP(3) NOT NULL,
  "payload" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "contract_events_pkey" PRIMARY KEY ("eventId")
);

CREATE INDEX IF NOT EXISTS "contract_events_type_occurredAt_idx" ON "contract_events"("type", "occurredAt");
CREATE INDEX IF NOT EXISTS "contract_events_orderId_occurredAt_idx" ON "contract_events"("orderId", "occurredAt");
CREATE INDEX IF NOT EXISTS "contract_events_hotelOrgId_occurredAt_idx" ON "contract_events"("hotelOrgId", "occurredAt");
CREATE INDEX IF NOT EXISTS "contract_events_supplierOrgId_occurredAt_idx" ON "contract_events"("supplierOrgId", "occurredAt");

CREATE OR REPLACE VIEW "v_contract_orders" AS
SELECT
  o."id" AS "orderId",
  o."tenantId" AS "hotelOrgId",
  s."tenantId" AS "supplierOrgId",
  o."status" AS "status",
  o."currency" AS "currency",
  CAST(ROUND((COALESCE(o."total", 0) - COALESCE(o."vatAmount", 0)) * 100) AS BIGINT) AS "orderNetPiastres",
  CAST(ROUND(COALESCE(o."vatAmount", 0) * 100) AS BIGINT) AS "vatPiastres",
  CAST(ROUND(COALESCE(o."total", 0) * 100) AS BIGINT) AS "grossPiastres",
  o."createdAt" AS "createdAt",
  o."updatedAt" AS "updatedAt"
FROM "Order" o
LEFT JOIN "Supplier" s ON s."id" = o."supplierId";

CREATE OR REPLACE VIEW "v_contract_receipts" AS
SELECT
  g."id" AS "receiptId",
  g."orderId" AS "orderId",
  o."tenantId" AS "hotelOrgId",
  s."tenantId" AS "supplierOrgId",
  g."status" AS "status",
  g."receivedAt" AS "receivedAt",
  g."createdAt" AS "createdAt"
FROM "GoodsReceiptNote" g
LEFT JOIN "Order" o ON o."id" = g."orderId"
LEFT JOIN "Supplier" s ON s."id" = g."supplierId";

CREATE OR REPLACE VIEW "v_contract_invoice_matches" AS
SELECT
  m."id" AS "matchId",
  m."invoiceId" AS "invoiceId",
  m."tenantId" AS "hotelOrgId",
  i."orderId" AS "orderId",
  m."status" AS "status",
  m."passed" AS "passed",
  m."computedAt" AS "computedAt",
  m."createdAt" AS "createdAt"
FROM "InvoiceMatch" m
LEFT JOIN "Invoice" i ON i."id" = m."invoiceId";
-- OC-END: contract events and contract views
