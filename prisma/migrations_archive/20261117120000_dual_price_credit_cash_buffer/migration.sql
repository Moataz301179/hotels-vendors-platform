-- Dual-Price Engine: credit_price, cash_price, buffer fields for factoring automation
-- HotelsVendors is a technical data orchestrator. No cash custody.

-- HotelVendorPrice: add dual-price columns
ALTER TABLE "HotelVendorPrice"
  ADD COLUMN IF NOT EXISTS "creditPrice" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "cashPrice" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "bufferRateBps" INTEGER DEFAULT 1200,
  ADD COLUMN IF NOT EXISTS "supplierConfirmedConversion" BOOLEAN DEFAULT false;

-- ProcurementQuote: dual-price fields for RFQ responses
ALTER TABLE "ProcurementQuote"
  ADD COLUMN IF NOT EXISTS "creditPrice" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "cashPrice" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "bufferRateBps" INTEGER DEFAULT 1200,
  ADD COLUMN IF NOT EXISTS "supplierConfirmedConversion" BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS "factoringDecision" TEXT DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS "factoringDecisionReason" TEXT,
  ADD COLUMN IF NOT EXISTS "factoringBlockedGate" TEXT,
  ADD COLUMN IF NOT EXISTS "factoringAllowedAt" TIMESTAMP(3);

-- OrderItem: dual-price fields for order lines
ALTER TABLE "OrderItem"
  ADD COLUMN IF NOT EXISTS "creditPrice" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "cashPrice" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "bufferRateBps" INTEGER DEFAULT 1200,
  ADD COLUMN IF NOT EXISTS "supplierConfirmedConversion" BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS "factoringDecision" TEXT DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS "factoringDecisionReason" TEXT;

-- FactoringRequest: resolved cash equivalent and buffer details
ALTER TABLE "FactoringRequest"
  ADD COLUMN IF NOT EXISTS "resolvedCashEquivalent" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "resolvedBufferBps" INTEGER,
  ADD COLUMN IF NOT EXISTS "convertedToCash" BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS "bufferAmount" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "supplierConfirmedAt" TIMESTAMP(3);

-- Indexes for factoring eligibility queries
CREATE INDEX IF NOT EXISTS "HotelVendorPrice_factoring_idx"
  ON "HotelVendorPrice"("supplierId", "creditPrice", "supplierConfirmedConversion")
  WHERE "deletedAt" IS NULL;

CREATE INDEX IF NOT EXISTS "ProcurementQuote_factoring_idx"
  ON "ProcurementQuote"("supplierId", "status", "creditPrice", "supplierConfirmedConversion")
  WHERE "deletedAt" IS NULL;

CREATE INDEX IF NOT EXISTS "FactoringRequest_resolved_buffer_idx"
  ON "FactoringRequest"("status", "resolvedBufferBps", "convertedToCash")
  WHERE "deletedAt" IS NULL;