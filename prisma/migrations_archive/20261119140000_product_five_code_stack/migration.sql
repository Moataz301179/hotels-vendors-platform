-- Five-code stack: UNSPSC + GTIN + Supplier SKU + HV Code + Barcode on Product
-- HV Code is the deterministic SKU already on Product. Barcode is supplier-scoped.
ALTER TABLE "Product"
  ADD COLUMN IF NOT EXISTS "barcode" TEXT,
  ADD COLUMN IF NOT EXISTS "gtin" TEXT,
  ADD COLUMN IF NOT EXISTS "supplierSku" TEXT,
  ADD COLUMN IF NOT EXISTS "unspsc" TEXT;

CREATE INDEX IF NOT EXISTS "Product_barcode_idx" ON "Product"("barcode");
CREATE INDEX IF NOT EXISTS "Product_unspsc_idx" ON "Product"("unspsc");
CREATE INDEX IF NOT EXISTS "Product_gtin_idx" ON "Product"("gtin");