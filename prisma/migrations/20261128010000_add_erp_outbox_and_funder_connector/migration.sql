CREATE TABLE IF NOT EXISTS "ErpOutbox" (
  "id" TEXT NOT NULL,
  "outboxId" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "entity" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "lastError" TEXT,
  "nextRetryAt" TIMESTAMP(3),
  "sentAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ErpOutbox_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ErpOutbox_outboxId_key" ON "ErpOutbox"("outboxId");
CREATE INDEX IF NOT EXISTS "ErpOutbox_tenantId_status_idx" ON "ErpOutbox"("tenantId","status");
CREATE INDEX IF NOT EXISTS "ErpOutbox_entity_entityId_idx" ON "ErpOutbox"("entity","entityId");
DO $$ BEGIN ALTER TABLE "ErpOutbox" ADD CONSTRAINT "ErpOutbox_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "FunderConnectorConfig" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "funderId" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "apiKeyRef" TEXT,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "sandbox" BOOLEAN NOT NULL DEFAULT true,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FunderConnectorConfig_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "FunderConnectorConfig_tenantId_funderId_key" ON "FunderConnectorConfig"("tenantId","funderId");
DO $$ BEGIN ALTER TABLE "FunderConnectorConfig" ADD CONSTRAINT "FunderConnectorConfig_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "FunderOnboardingSession" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "funderId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'NOT_STARTED',
  "kycState" JSONB,
  "agreementId" TEXT,
  "agreementSignedAt" TIMESTAMP(3),
  "eligibility" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FunderOnboardingSession_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "FunderOnboardingSession_tenantId_funderId_status_idx" ON "FunderOnboardingSession"("tenantId","funderId","status");
DO $$ BEGIN ALTER TABLE "FunderOnboardingSession" ADD CONSTRAINT "FunderOnboardingSession_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "FunderOnboardingSession" ADD CONSTRAINT "FunderOnboardingSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "FinancingRequest" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "funderId" TEXT NOT NULL,
  "invoiceId" TEXT,
  "orderId" TEXT,
  "amount" DECIMAL(18,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'EGP',
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "idempotencyKey" TEXT,
  "externalRef" TEXT,
  "payload" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FinancingRequest_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "FinancingRequest_tenantId_idempotencyKey_key" ON "FinancingRequest"("tenantId","idempotencyKey");
CREATE INDEX IF NOT EXISTS "FinancingRequest_tenantId_funderId_status_idx" ON "FinancingRequest"("tenantId","funderId","status");
DO $$ BEGIN ALTER TABLE "FinancingRequest" ADD CONSTRAINT "FinancingRequest_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER TABLE "FinancingRequest" ADD CONSTRAINT "FinancingRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
