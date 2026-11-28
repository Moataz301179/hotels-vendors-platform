import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

const original = process.env.HV_INVOICE_MATCH_SHADOW;

describe("invoice match shadow flag", () => {
  beforeEach(() => { vi.resetModules(); delete process.env.HV_INVOICE_MATCH_SHADOW; });
  afterEach(() => { if (original === undefined) delete process.env.HV_INVOICE_MATCH_SHADOW; else process.env.HV_INVOICE_MATCH_SHADOW = original; });

  it("is off by default", async () => {
    const { isInvoiceMatchShadowEnabled } = await import("@/lib/accounting/invoice-match-flag");
    expect(isInvoiceMatchShadowEnabled()).toBe(false);
  });

  it("enables only when explicitly set to true", async () => {
    process.env.HV_INVOICE_MATCH_SHADOW = "true";
    const { isInvoiceMatchShadowEnabled } = await import("@/lib/accounting/invoice-match-flag");
    expect(isInvoiceMatchShadowEnabled()).toBe(true);
  });
});
