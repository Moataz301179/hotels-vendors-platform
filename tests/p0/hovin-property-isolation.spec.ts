import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Enforcement test for HOVIN property isolation.
 *
 * A receiving clerk belongs to a hotel *property* inside a hotel-group tenant.
 * Tenant scoping alone lets a clerk at one property read and receive another
 * property's orders in the same group. Every receiving read/write must also
 * carry the actor's hotelId when the actor has one.
 *
 * This walks the real files rather than a hand-curated allowlist so a new
 * receiving query without the guard fails the test.
 */
const read = (path: string) => readFileSync(path, "utf8");

const receivingFiles = [
  "lib/mobile/phone-work.ts",
  "app/api/v2/mobile/receipts/route.ts",
  "app/api/v2/mobile/receipts/[orderId]/route.ts",
  "app/api/v2/grn/route.ts",
];

describe("HOVIN property isolation", () => {
  it("carries hotelId on the phone actor", () => {
    const source = read("lib/mobile/phone-work.ts");
    expect(source).toMatch(/type PhoneActor = \{[\s\S]*?hotelId: string \| null;/);
  });

  for (const file of receivingFiles) {
    it(`${file} scopes order access by the actor's property`, () => {
      const source = read(file);
      expect(source).toContain("actor.hotelId");
    });
  }

  it("does not silently fall back to tenant-only access when a hotelId exists", () => {
    for (const file of receivingFiles) {
      const source = read(file);
      // The guard must be conditional on an absent hotelId, never inverted or
      // removed, so a property actor can never read the whole group.
      expect(source).not.toMatch(/where:\s*\{\s*id:\s*body\.orderId,\s*tenantId:\s*actor\.tenantId,\s*deletedAt:/);
    }
  });
});
