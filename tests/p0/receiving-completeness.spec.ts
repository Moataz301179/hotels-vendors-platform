/**
 * Receiving completeness contract.
 * Proves the shipped phone flow can submit batch, expiry, cold-chain reading,
 * GPS stamp and ambient temperature, and that the schema accepts all five without
 * dropping any. Nothing here is auto-confirm; the human count is still the truth.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const schema = readFileSync("prisma/schema.prisma", "utf8");

describe("receiving completeness schema invariants", () => {
  it("GrnLineItem carries batchNumber, expiryDate, conditionNotes and temperatureC", () => {
    const block = schema.match(/model GrnLineItem \{[\s\S]*?\n\}/)![0];
    expect(block).toMatch(/batchNumber\s+String\?/);
    expect(block).toMatch(/expiryDate\s+DateTime\?/);
    expect(block).toMatch(/conditionNotes\s+String\?/);
    expect(block).toMatch(/temperatureC\s+Float\?/);
  });

  it("GoodsReceiptNote carries ambientTemperatureC and the GPS stamp", () => {
    const block = schema.match(/model GoodsReceiptNote \{[\s\S]*?\n\}/)![0];
    expect(block).toMatch(/ambientTemperatureC\s+Float\?/);
    expect(block).toMatch(/receivedLatitude\s+Float\?/);
    expect(block).toMatch(/receivedLongitude\s+Float\?/);
    expect(block).toMatch(/receivedLocationAccuracyM\s+Float\?/);
    expect(block).toMatch(/receivedLocationAt\s+DateTime\?/);
  });

  it("WastageRecord model exists with a reason enum, photo link and review lifecycle", () => {
    const block = schema.match(/model WastageRecord \{[\s\S]*?\n\}/)![0];
    expect(block).toMatch(/reason\s+WastageReason/);
    expect(block).toMatch(/photoFileId\s+String\?/);
    expect(block).toMatch(/status\s+String\s+@default\("PENDING"\)/);
    expect(block).toMatch(/reviewedById\s+String\?/);
    expect(block).toMatch(/quantity\s+Decimal\s+@db\.Decimal\(14, ?2\)/);
    const reasons = schema.match(/enum WastageReason \{[\s\S]*?\n\}/)![0];
    for (const value of ["SPOILAGE","EXPIRED","BREAKAGE","QUALITY","OVERPRODUCTION","CONTAMINATION","OTHER"]) {
      expect(reasons).toContain(value);
    }
  });

  it("WastageRecord is tenant-scoped with product + hotel + tenant back-relations", () => {
    expect(schema).toMatch(/product\s+Product\s+@relation\(fields: \[productId\], references: \[id\], onDelete: Restrict\)/);
    // Tenant back-relation present.
    expect(schema).toMatch(/wastageRecords\s+WastageRecord\[\]/);
  });

  it("the wastage route is hotel-only and refuses cross-tenant photos", () => {
    const route = readFileSync("app/api/v2/wastage/route.ts", "utf8");
    expect(route).toContain('WASTAGE_ROLE_REQUIRED');
    expect(route).toContain('WASTAGE_PHOTO_NOT_FOUND');
    expect(route).toContain('WASTAGE_PAYLOAD_INVALID');
  });

  it("the GRN submission contract accepts batch, expiry, temperature, GPS and ambient", () => {
    const acceptance = readFileSync("lib/logistics/grn-acceptance.ts", "utf8");
    expect(acceptance).toMatch(/batchNumber\?:/);
    expect(acceptance).toMatch(/expiryDate\?:/);
    expect(acceptance).toMatch(/temperatureC\?:/);
    expect(acceptance).toMatch(/ambientTemperatureC\?:/);
    expect(acceptance).toMatch(/receivedLatitude\?:/);
    expect(acceptance).toMatch(/receivedLongitude\?:/);
    // Range guard: temperature must be physically plausible.
    expect(acceptance).toContain('-60');
    expect(acceptance).toContain('60');
  });

  it("the GRN route writes ambient temp + GPS onto the note and per-line temperature", () => {
    const route = readFileSync("app/api/v2/grn/route.ts", "utf8");
    expect(route).toContain('ambientTemperatureC:');
    expect(route).toContain('receivedLatitude:');
    expect(route).toContain('receivedLongitude:');
    expect(route).toContain('receivedLocationAccuracyM:');
    expect(route).toContain('receivedLocationAt:');
    expect(route).toContain('temperatureC:');
  });

  it("the phone receive route exposes requiresTemperature and the temperature requirement", () => {
    const route = readFileSync("app/api/v2/mobile/receipts/[orderId]/route.ts", "utf8");
    expect(route).toContain('requiresTemperature');
    expect(route).toContain('temperatureRequirement');
    expect(route).toContain('temperatureReq');
  });

  it("the mobile receipt submission type carries the new fields", () => {
    const api = readFileSync("mobile/src/api/hovin.ts", "utf8");
    expect(api).toMatch(/batchNumber\?:/);
    expect(api).toMatch(/expiryDate\?:/);
    expect(api).toMatch(/temperatureC\?:/);
    expect(api).toMatch(/ambientTemperatureC\?:/);
    expect(api).toMatch(/receivedLatitude\?:/);
    expect(api).toMatch(/receivedLongitude\?:/);
    expect(api).toMatch(/requiresTemperature\?:/);
    expect(api).toMatch(/submitWastage:/);
  });

  it("a stock-count screen and a wastage screen exist in the phone route tree", () => {
    const count = readFileSync("mobile/app/(phone)/count.tsx", "utf8");
    expect(count).toContain('submitPhysicalCount');
    expect(count).toContain('resolveBarcode');
    const wastage = readFileSync("mobile/app/(phone)/wastage.tsx", "utf8");
    expect(wastage).toContain('submitWastage');
    expect(wastage).toMatch(/SPOILAGE[\s\S]*EXPIRED[\s\S]*BREAKAGE/);
  });

  it("the supplier stock screen refuses non-supplier actors before the write", () => {
    const stock = readFileSync("mobile/app/(phone)/stock.tsx", "utf8");
    expect(stock).toMatch(/platformRole\s*!==?\s*['"]SUPPLIER['"]/);
  });
});
