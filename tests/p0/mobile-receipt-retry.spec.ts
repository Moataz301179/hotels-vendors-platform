import { describe, expect, it } from "vitest";
import { HovinApiError, isRetryableReceiptFailure } from "@/mobile/src/api/hovin";

describe("mobile receipt retry classification", () => {
  it("queues transport failures with no HTTP response", () => {
    expect(isRetryableReceiptFailure(new TypeError("fetch failed"))).toBe(true);
  });

  it("queues server-side failures and retryable throttling (408/429/5xx)", () => {
    for (const status of [408, 429, 500, 503]) {
      expect(isRetryableReceiptFailure(new HovinApiError(status, "x"))).toBe(true);
    }
  });

  it("surfaces deterministic client errors immediately (4xx except 408/429), boundary 499/500", () => {
    for (const status of [400, 401, 403, 404, 409, 422, 499]) {
      expect(isRetryableReceiptFailure(new HovinApiError(status, "x"))).toBe(false);
    }
    // boundary: 499 is client (not queued), 500 is server (queued)
    expect(isRetryableReceiptFailure(new HovinApiError(499, "x"))).toBe(false);
    expect(isRetryableReceiptFailure(new HovinApiError(500, "x"))).toBe(true);
  });
});
