import { readFileSync } from "node:fs";
import { join } from "node:path";

const source = readFileSync(join(process.cwd(), "scripts/verify-live-procurement-schema.mjs"), "utf8");

describe("release schema gate", () => {
  it("requires the physical-count, stock-location, and wastage tables before activation", () => {
    const required = [
      "PhysicalInventoryCount",
      "locationName",
      "stockLocationId",
      "WastageRecord",
      "submittedById",
      "reviewedById",
    ];
    for (const needle of required) {
      expect(source).toContain(needle);
    }
    // And the Prisma schema itself carries both tables so deployment cannot silently skip them.
    const schema = readFileSync(join(process.cwd(), "prisma/schema.prisma"), "utf8");
    expect(schema).toMatch(/model PhysicalInventoryCount \{/);
    expect(schema).toMatch(/locationName\s+String\?/);
    expect(schema).toMatch(/model WastageRecord \{/);
  });
});
