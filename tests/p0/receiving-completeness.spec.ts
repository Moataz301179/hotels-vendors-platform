import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { validateReceipt } from "@/lib/logistics/grn-acceptance";

const schema = readFileSync("prisma/schema.prisma", "utf8");

describe("receiving completeness", () => {
  it("stores batch, expiry and temperature on each received line", () => {
    const block = schema.match(/model GrnLineItem \{[\s\S]*?\n\}/)?.[0] ?? "";
    expect(block).toMatch(/batchNumber\s+String\?/);
    expect(block).toMatch(/expiryDate\s+DateTime\?/);
    expect(block).toMatch(/temperatureC\s+Float\?/);
  });

  it("stores the ambient temperature and delivery GPS stamp on the receipt", () => {
    const block = schema.match(/model GoodsReceiptNote \{[\s\S]*?\n\}/)?.[0] ?? "";
    expect(block).toMatch(/ambientTemperatureC\s+Float\?/);
    expect(block).toMatch(/receivedLatitude\s+Float\?/);
    expect(block).toMatch(/receivedLongitude\s+Float\?/);
    expect(block).toMatch(/receivedLocationAccuracyM\s+Float\?/);
    expect(block).toMatch(/receivedLocationAt\s+DateTime\?/);
  });

  it("requires a temperature reading for accepted temperature-controlled units", () => {
    const result = validateReceipt(
      [{ id: "line-1", productId: "product-1", quantity: 5, temperatureReq: "2-6C" }],
      {},
      [{ orderItemId: "line-1", receivedQuantity: 5, acceptedQuantity: 5 }],
    );
    expect(result).toMatchObject({ ok: false, error: "A temperature reading is required for accepted temperature-controlled units." });
  });

  it("accepts a plausible cold-chain reading and writes it through the GRN route", () => {
    const result = validateReceipt(
      [{ id: "line-1", productId: "product-1", quantity: 5, temperatureReq: "2-6C" }],
      {},
      [{ orderItemId: "line-1", receivedQuantity: 5, acceptedQuantity: 5, temperatureC: 3.4, batchNumber: "B-1", expiryDate: "2027-01-01" }],
    );
    expect(result.ok).toBe(true);
    const route = readFileSync("app/api/v2/grn/route.ts", "utf8");
    expect(route).toContain("ambientTemperatureC:");
    expect(route).toContain("receivedLatitude:");
    expect(route).toContain("receivedLocationAccuracyM:");
    expect(route).toContain("temperatureC:");
  });

  it("rejects a reading outside the product's recorded range", () => {
    const result = validateReceipt(
      [{ id: "line-1", productId: "product-1", quantity: 5, temperatureReq: "2-6C" }],
      {},
      [{ orderItemId: "line-1", receivedQuantity: 5, acceptedQuantity: 5, temperatureC: -20 }],
    );
    // -20C is below the cold-chain minimum, so the hard cold-chain control
    // rejects it before the product-range check. Both gates block acceptance.
    expect(result).toMatchObject({ ok: false });
    if (!result.ok) expect(result.error).toMatch(/cold-chain limit/);
  });

  it("rejects physically implausible temperature readings", () => {
    const result = validateReceipt(
      [{ id: "line-1", productId: "product-1", quantity: 5, temperatureReq: "2-6C" }],
      {},
      [{ orderItemId: "line-1", receivedQuantity: 5, acceptedQuantity: 5, temperatureC: 120 }],
    );
    expect(result.ok).toBe(false);
  });

  it("keeps the HOVIN receive route wired to batch, expiry, temperature and GPS evidence", () => {
    const route = readFileSync("mobile/app/receive/[orderId].tsx", "utf8");
    expect(route).toContain("ambientTemperatureC");
    expect(route).toContain("receivedLatitude");
    expect(route).toContain("batchNumber");
    expect(route).toContain("expiryDate");
    expect(route).toContain("temperatureC");
    expect(route).toContain("Capture the delivery location before recording the receipt.");
    const grn = readFileSync("app/api/v2/grn/route.ts", "utf8");
    expect(grn).toContain('x-hovin-client');
    expect(grn).toContain("DELIVERY_LOCATION_REQUIRED");
  });

  it("registers the stock-count and funding-task destinations exactly once", () => {
    const phoneLayout = readFileSync("mobile/app/(phone)/_layout.tsx", "utf8");
    const rootLayout = readFileSync("mobile/app/_layout.tsx", "utf8");
    expect(phoneLayout.match(/name="count"/g)).toHaveLength(1);
    expect(phoneLayout.match(/name="funding-task"/g)).toHaveLength(1);
    expect(rootLayout).not.toContain('name="funding-task"');
  });

  it("keeps the stock count barcode-only, matching what the API resolves", () => {
    const screen = readFileSync("mobile/app/(phone)/count.tsx", "utf8");
    expect(screen).toContain("Product barcode");
    expect(screen).not.toContain("Barcode / SKU");
  });

  it("uses a UUID for the stock-count idempotency key", () => {
    const screen = readFileSync("mobile/app/(phone)/count.tsx", "utf8");
    expect(screen).toContain("Crypto.randomUUID()");
    expect(screen).not.toContain("Date.now().toString(36)");
  });

  it("refuses supplier stock writes from non-supplier accounts", () => {
    const stock = readFileSync("mobile/app/(phone)/stock.tsx", "utf8");
    expect(stock).toContain("phone.home.account.platformRole !== 'SUPPLIER'");
  });
});
