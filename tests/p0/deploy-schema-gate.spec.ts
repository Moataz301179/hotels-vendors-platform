import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(join(process.cwd(), "scripts/verify-live-procurement-schema.mjs"), "utf8");

describe("release schema gate", () => {
  it("requires the receiving, pricing and fee-snapshot columns before activation", () => {
    for (const required of [
      "ambientTemperatureC",
      "receivedLatitude",
      "receivedLocationAccuracyM",
      "temperatureC",
      "conversionBufferBps",
      "minFactorBufferBps",
      "ContractRateBaseline",
      "holdReason",
      "releasedAt",
      "CreditReservation",
      "CreditLine",
      "Schedule",
      "PaymentAllocation",
      "releasedAmount",
    ]) {
      expect(source).toContain(required);
    }
  });
});
