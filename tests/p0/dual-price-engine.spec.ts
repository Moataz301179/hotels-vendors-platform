import { describe, expect, it } from "vitest";
import {
  BUFFER_DEFAULT_RATE_BPS,
  BUFFER_BLOCK_THRESHOLD_BPS,
  decideAutomation,
  resolveDualPrice,
  DualPriceEngineError,
} from "@/lib/fintech/dual-price-engine";

/**
 * Dual-Price Engine invariants.
 *
 * Money model: credit 100 / cash 88 → buffer 12%.
 *   - Automation negotiates on the CASH price only (48h supplier payment).
 *   - Credit-only prices convert at 12% and REQUIRE supplier confirmation.
 *   - Buffer < 8% blocks factoring.
 *   - Cash-only prices never factor.
 */

describe("dual-price engine — scenario detection", () => {
  it("detects BOTH_PRICES when credit and cash are supplied", () => {
    const r = resolveDualPrice({ supplierCreditPrice: 100, supplierCashPrice: 88 });
    expect(r.scenario).toBe("BOTH_PRICES");
    expect(r.creditPrice).toBe(100);
    expect(r.cashPrice).toBe(88);
  });

  it("detects CREDIT_ONLY when only a credit price is supplied", () => {
    const r = resolveDualPrice({ supplierCreditPrice: 100, supplierCashPrice: null });
    expect(r.scenario).toBe("CREDIT_ONLY");
    expect(r.cashPrice).toBeNull();
  });

  it("detects CASH_ONLY when only a cash price is supplied", () => {
    const r = resolveDualPrice({ supplierCreditPrice: null, supplierCashPrice: 88 });
    expect(r.scenario).toBe("CASH_ONLY");
    expect(r.creditPrice).toBeNull();
  });

  it("rejects a line with no prices at all", () => {
    expect(() => resolveDualPrice({ supplierCreditPrice: null, supplierCashPrice: null })).toThrow(DualPriceEngineError);
  });

  it("rejects a negative price", () => {
    expect(() => resolveDualPrice({ supplierCreditPrice: -5, supplierCashPrice: null })).toThrow(DualPriceEngineError);
  });

  it("rejects a cash price above the credit price", () => {
    expect(() => resolveDualPrice({ supplierCreditPrice: 88, supplierCashPrice: 100 })).toThrow(DualPriceEngineError);
  });
});

describe("dual-price engine — conversion (credit-only)", () => {
  it("converts credit 100 to cash 88 at the 12% buffer", () => {
    const r = resolveDualPrice({ supplierCreditPrice: 100, supplierCashPrice: null, supplierConfirmedConversion: true });
    expect(r.convertedCashPrice).toBe(88);
    expect(r.resolvedBufferBps).toBe(BUFFER_DEFAULT_RATE_BPS);
    expect(r.bufferAmount).toBe(12);
  });

  it("is NOT factorable until the supplier confirms the conversion", () => {
    const unconfirmed = resolveDualPrice({ supplierCreditPrice: 100, supplierCashPrice: null, supplierConfirmedConversion: false });
    expect(unconfirmed.factorable).toBe(false);
    expect(unconfirmed.blockingGate).toBe("SUPPLIER_CONFIRMATION_REQUIRED");

    const confirmed = resolveDualPrice({ supplierCreditPrice: 100, supplierCashPrice: null, supplierConfirmedConversion: true });
    expect(confirmed.factorable).toBe(true);
    expect(confirmed.blockingGate).toBe("NONE");
  });

  it("negotiates the 48h automation on the converted cash price", () => {
    const r = resolveDualPrice({ supplierCreditPrice: 100, supplierCashPrice: null, supplierConfirmedConversion: true });
    expect(r.automationPrice).toBe(88);
    expect(r.automationPriceBasis).toBe("converted_cash");
  });
});

describe("dual-price engine — buffer gate (both prices)", () => {
  it("passes when the buffer is exactly 12%", () => {
    const r = resolveDualPrice({ supplierCreditPrice: 100, supplierCashPrice: 88 });
    expect(r.resolvedBufferBps).toBe(1200);
    expect(r.factorable).toBe(true);
    expect(r.blockingGate).toBe("NONE");
  });

  it("blocks when the buffer falls below 8%", () => {
    // buffer = (100 - 95) / 100 = 5% < 8%
    const r = resolveDualPrice({ supplierCreditPrice: 100, supplierCashPrice: 95 });
    expect(r.resolvedBufferBps).toBe(500);
    expect(r.factorable).toBe(false);
    expect(r.blockingGate).toBe("BUFFER_TOO_LOW");
  });

  it("passes at exactly the 8% threshold", () => {
    // buffer = (100 - 92) / 100 = 8%
    const r = resolveDualPrice({ supplierCreditPrice: 100, supplierCashPrice: 92 });
    expect(r.resolvedBufferBps).toBe(800);
    expect(r.factorable).toBe(true);
  });

  it("blocks at 7.99% (one basis point under the floor)", () => {
    // buffer = (10000 - 9201) / 10000 = 7.99%
    const r = resolveDualPrice({ supplierCreditPrice: 10000, supplierCashPrice: 9201 });
    expect(r.resolvedBufferBps).toBe(799);
    expect(r.factorable).toBe(false);
    expect(r.blockingGate).toBe("BUFFER_TOO_LOW");
  });
});

describe("dual-price engine — cash-only path", () => {
  it("never factors a cash-only price", () => {
    const r = resolveDualPrice({ supplierCreditPrice: null, supplierCashPrice: 88 });
    expect(r.factorable).toBe(false);
    expect(r.blockingGate).toBe("CASH_ONLY");
    expect(r.automationPrice).toBe(88);
    expect(r.automationPriceBasis).toBe("cash_price");
  });
});

describe("dual-price engine — automation decision", () => {
  it("decideAutomation mirrors resolveDualPrice for the 48h automation", () => {
    const d = decideAutomation({ supplierCreditPrice: 100, supplierCashPrice: null, supplierConfirmedConversion: true });
    expect(d.proceed).toBe(true);
    expect(d.priceBasis).toBe("converted_cash");
    expect(d.automationPrice).toBe(88);

    const blocked = decideAutomation({ supplierCreditPrice: 100, supplierCashPrice: 95 });
    expect(blocked.proceed).toBe(false);
    expect(blocked.blockingGate).toBe("BUFFER_TOO_LOW");
  });

  it("uses integer-cents arithmetic with zero float drift", () => {
    // 100.00 credit / 88.00 cash must resolve to exactly 1200 bps, not 1199.99.
    const r = resolveDualPrice({ supplierCreditPrice: 100.0, supplierCashPrice: 88.0 });
    expect(r.resolvedBufferBps).toBe(1200);
    expect(r.bufferAmount).toBe(12);
    expect(r.automationPrice).toBe(88);
  });
});

describe("dual-price engine — policy constants", () => {
  it("default buffer is 12% and the block threshold is 8%", () => {
    expect(BUFFER_DEFAULT_RATE_BPS).toBe(1200);
    expect(BUFFER_BLOCK_THRESHOLD_BPS).toBe(800);
  });
});
