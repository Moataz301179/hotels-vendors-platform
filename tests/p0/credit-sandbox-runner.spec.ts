import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const source = readFileSync(join(process.cwd(), "scripts/testing/credit-lifecycle-scenarios.ts"), "utf8");

describe("credit-lifecycle sandbox production-path contract", () => {
  it("imports and executes the real order route and credit service", () => {
    expect(source).toContain('await import("@/app/api/v2/orders/route")');
    expect(source).toContain("PATCH: transitionOrder");
    expect(source).toContain('await import("@/lib/accounting/credit-line")');
    expect(source).toContain("reserveCredit, releaseCredit");
    expect(source).toContain("await transitionOrder(new Request(");
    expect(source).toContain("await prisma.$transaction((tx) => reserveCredit(tx,");
    expect(source).toContain("await prisma.$transaction((tx) => releaseCredit(tx,");
  });

  it("has no raw CreditLine increment or decrement scenarios", () => {
    expect(source).not.toMatch(/creditLine\.updateMany\([^)]*increment/);
    expect(source).not.toMatch(/creditLine\.updateMany\([^)]*decrement/);
  });

  it("fails closed outside the named local scratch database", () => {
    expect(source).toContain("credit lifecycle sandbox refuses any target other than the local hv_credit_sandbox database");
    expect(source).toContain('process.env.DATABASE_URL !== "postgresql://127.0.0.1/hv_credit_sandbox"');
  });
});
