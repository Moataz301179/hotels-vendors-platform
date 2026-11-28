-- OC-BEGIN: carrier assignment history
CREATE TABLE IF NOT EXISTS "carrier_assignment_history" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "assignmentId" TEXT NOT NULL,
  "hotelTenantId" TEXT NOT NULL,
  "fromCarrierProfileId" TEXT,
  "toCarrierProfileId" TEXT NOT NULL,
  "fromCarrierTenantId" TEXT,
  "toCarrierTenantId" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "actorRole" TEXT NOT NULL,
  "reason" TEXT,
  "previousStatus" TEXT,
  "nextStatus" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "carrier_assignment_history_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "carrier_assignment_history_orderId_createdAt_idx" ON "carrier_assignment_history"("orderId", "createdAt");
CREATE INDEX IF NOT EXISTS "carrier_assignment_history_assignmentId_createdAt_idx" ON "carrier_assignment_history"("assignmentId", "createdAt");
CREATE INDEX IF NOT EXISTS "carrier_assignment_history_toCarrierTenantId_createdAt_idx" ON "carrier_assignment_history"("toCarrierTenantId", "createdAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'carrier_assignment_history_assignmentId_fkey'
  ) THEN
    ALTER TABLE "carrier_assignment_history"
      ADD CONSTRAINT "carrier_assignment_history_assignmentId_fkey"
      FOREIGN KEY ("assignmentId") REFERENCES "CarrierOrderAssignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
-- OC-END: carrier assignment history
