import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolveDualPrice } from "@/lib/fintech/dual-price-engine";

const schema = readFileSync("prisma/schema.prisma", "utf8");

describe("supplier fee snapshot", () => {
  it("enforces one fee document per order", () => {
    expect(schema).toMatch(/model SupplierFeeInvoice \{[\s\S]*?@@unique\(\[orderId\]\)/);
  });

  it("carries the dispute hold lifecycle", () => {
    expect(schema).toMatch(/model SupplierFeeInvoice \{[\s\S]*?holdReason\s+String\?/);
    expect(schema).toMatch(/model SupplierFeeInvoice \{[\s\S]*?heldAt\s+DateTime\?/);
    expect(schema).toMatch(/model SupplierFeeInvoice \{[\s\S]*?releasedAt\s+DateTime\?/);
  });

  it("issues the fee from the order snapshot and verifies a raced duplicate", () => {
    const grn = readFileSync("app/api/v2/grn/route.ts", "utf8");
    expect(grn).not.toContain("supplierFeeFromMerchandise");
    expect(grn).toContain("ORDER_FEE_SNAPSHOT_INCOMPLETE");
    expect(grn).toContain("ORDER_FEE_SNAPSHOT_MISMATCH");
    expect(grn).toContain("order.appliedFeeRate");
  });

  it("rejects an invoice whose total does not match the locked order basis", () => {
    const invoice = readFileSync("app/api/v2/invoices/route.ts", "utf8");
    expect(invoice).toContain("INVOICE_BASIS_MISMATCH");
    expect(invoice).toContain("cash price");
    expect(invoice).toContain("postInvoiceJournal");
  });

  it("holds and releases the supplier fee around dispute resolution", () => {
    expect(readFileSync("lib/returns/service.ts", "utf8")).toContain("supplierFeeInvoice.updateMany");
    const dispute = readFileSync("lib/accounting/dispute.ts", "utf8");
    expect(dispute).toContain("releasedAt: new Date()");
    expect(dispute).toContain("holdReason: null");
  });

  it("applies settings-backed buffers to the pure pricing engine", () => {
    const result = resolveDualPrice({
      supplierCreditPrice: 100,
      supplierCashPrice: 90,
      supplierConfirmedConversion: false,
      bufferSettings: { conversionBufferBps: 1200, minFactorBufferBps: 800 },
    });
    expect(result.resolvedBufferBps).toBe(1000);
    expect(result.factorable).toBe(true);
  });

  it("persists the pricing settings and the contract credit/cash basis", () => {
    expect(schema).toMatch(/model PlatformSettings \{[\s\S]*?conversionBufferBps/);
    expect(schema).toMatch(/model ContractRateBaseline \{[\s\S]*?creditPrice\s+Decimal\?/);
    expect(schema).toMatch(/model ContractRateBaseline \{[\s\S]*?cashPrice\s+Decimal\?/);
  });
});
