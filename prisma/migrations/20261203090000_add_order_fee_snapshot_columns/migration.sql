-- Additive snapshot columns for immutable fee/delivery capture at order creation.
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "platformFeeRate" DECIMAL(6,4);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "platformFeeAmount" DECIMAL(12,2);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "deliveryFeeRate" DECIMAL(6,4);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "deliveryFeeAmount" DECIMAL(12,2);
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "deliveryCurrency" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "deliveryFeeSource" TEXT;
