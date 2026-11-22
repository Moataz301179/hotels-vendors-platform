import { describe, expect, it } from "vitest";
import { HovinApiError } from "../api/hovin";
import {
  QUOTE_PAYLOAD_KEYS,
  buildQuotePayload,
  classifyQuoteFailure,
  type QuoteDraft,
} from "./quoteSubmission";

const DRAFT: QuoteDraft = {
  unitPrice: "12.50",
  deliveryFee: "5",
  taxAmount: "1.25",
  leadTime: "3",
};

const FORBIDDEN_KEYS = [
  "tenantId",
  "role",
  "platformRole",
  "hotelId",
  "supplierId",
  "status",
  "etaCleared",
];

describe("supplier quote submission", () => {
  it("builds the exact wire payload with the granted quantity", () => {
    const result = buildQuotePayload("rfq-1", { requestedQty: 8 }, DRAFT);
    expect(result).toEqual({
      ok: true,
      payload: {
        rfqId: "rfq-1",
        unitPrice: 12.5,
        quantity: 8,
        deliveryFee: 5,
        taxAmount: 1.25,
        leadTimeDays: 3,
      },
    });
  });

  it("never takes quantity from the editable draft, even if one is supplied", () => {
    const draft = { ...DRAFT, quantity: "999" } as QuoteDraft & { quantity: string };
    const result = buildQuotePayload("rfq-1", { requestedQty: 8 }, draft);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.payload.quantity).toBe(8);
  });

  it("omits leadTimeDays when the operator left it blank", () => {
    const result = buildQuotePayload("rfq-1", { requestedQty: 2 }, { ...DRAFT, leadTime: "  " });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.payload).not.toHaveProperty("leadTimeDays");
  });

  it("defaults blank fee fields to zero but requires a positive unit price", () => {
    const result = buildQuotePayload("rfq-1", { requestedQty: 2 }, {
      ...DRAFT,
      deliveryFee: "",
      taxAmount: "",
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.payload).toMatchObject({ deliveryFee: 0, taxAmount: 0 });
    expect(buildQuotePayload("rfq-1", { requestedQty: 2 }, { ...DRAFT, unitPrice: "" }).ok).toBe(false);
    expect(buildQuotePayload("rfq-1", { requestedQty: 2 }, { ...DRAFT, unitPrice: "-1" }).ok).toBe(false);
  });

  it("rejects non-finite, negative and malformed input", () => {
    expect(buildQuotePayload("rfq-1", { requestedQty: 2 }, { ...DRAFT, unitPrice: "abc" }).ok).toBe(false);
    expect(buildQuotePayload("rfq-1", { requestedQty: 2 }, { ...DRAFT, deliveryFee: "-3" }).ok).toBe(false);
    expect(buildQuotePayload("rfq-1", { requestedQty: 2 }, { ...DRAFT, taxAmount: "NaN" }).ok).toBe(false);
    expect(buildQuotePayload("rfq-1", { requestedQty: 2 }, { ...DRAFT, leadTime: "1.5" }).ok).toBe(false);
    expect(buildQuotePayload("rfq-1", { requestedQty: 2 }, { ...DRAFT, leadTime: "-2" }).ok).toBe(false);
  });

  it("refuses to build without a granted RFQ id and positive requested quantity", () => {
    expect(buildQuotePayload("", { requestedQty: 2 }, DRAFT).ok).toBe(false);
    expect(buildQuotePayload("rfq-1", { requestedQty: 0 }, DRAFT).ok).toBe(false);
    expect(buildQuotePayload("rfq-1", { requestedQty: 1.5 }, DRAFT).ok).toBe(false);
  });

  it("sends no client-selected ownership or workflow state", () => {
    const result = buildQuotePayload("rfq-1", { requestedQty: 8 }, DRAFT);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const keys = Object.keys(result.payload);
    for (const key of keys) expect(QUOTE_PAYLOAD_KEYS).toContain(key);
    for (const key of FORBIDDEN_KEYS) expect(keys).not.toContain(key);
  });

  it("maps transport results to honest screen states", () => {
    expect(classifyQuoteFailure(new HovinApiError(403, "FORBIDDEN"))).toBe("forbidden");
    expect(classifyQuoteFailure(new HovinApiError(404, "NOT_FOUND"))).toBe("not-found");
    expect(classifyQuoteFailure(new HovinApiError(409, "CONFLICT"))).toBe("conflict");
    expect(classifyQuoteFailure(new HovinApiError(0, "HOVIN_API_ORIGIN_NOT_CONFIGURED"))).toBe("offline");
    expect(classifyQuoteFailure(new HovinApiError(503, "UNAVAILABLE"))).toBe("offline");
    expect(classifyQuoteFailure(new Error("network"))).toBe("offline");
    expect(classifyQuoteFailure(new HovinApiError(400, "BAD_INPUT"))).toBe("error");
    expect(classifyQuoteFailure(new HovinApiError(401, "SESSION_TOKEN_UNAVAILABLE"))).toBe("error");
  });
});
