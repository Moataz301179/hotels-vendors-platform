-- OC-BEGIN: alert escalations
CREATE TABLE IF NOT EXISTS "alert_escalations" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "owner" TEXT NOT NULL,
  "nextStep" TEXT NOT NULL,
  "deadlineAt" TIMESTAMP(3) NOT NULL,
  "detectedAt" TIMESTAMP(3) NOT NULL,
  "overdueMinutes" INTEGER NOT NULL,
  "escalationLevel" TEXT NOT NULL,
  "windowKey" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "alert_escalations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "alert_escalations_windowKey_key" ON "alert_escalations"("windowKey");
CREATE INDEX IF NOT EXISTS "alert_escalations_tenantId_status_detectedAt_idx" ON "alert_escalations"("tenantId", "status", "detectedAt");
CREATE INDEX IF NOT EXISTS "alert_escalations_orderId_detectedAt_idx" ON "alert_escalations"("orderId", "detectedAt");
-- OC-END: alert escalations
