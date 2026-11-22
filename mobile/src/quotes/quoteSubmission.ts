/**
 * Pure contract helpers for the supplier RFQ response form.
 *
 * The server owns the RFQ, the granted quantity and the quote record. This
 * module only validates operator input and maps transport failures to honest
 * screen states; it never invents workflow fields or an identity for the
 * buyer behind the request.
 */
import { HovinApiError, isRetryableReceiptFailure, type SupplierRequest } from "../api/hovin";

export type QuoteDraft = {
  unitPrice: string;
  deliveryFee: string;
  taxAmount: string;
  leadTime: string;
};

export type QuotePayload = {
  rfqId: string;
  unitPrice: number;
  quantity: number;
  deliveryFee: number;
  taxAmount: number;
  leadTimeDays?: number;
};

export type QuoteBuildResult =
  | { ok: true; payload: QuotePayload }
  | { ok: false };

export type QuoteFailureState = "offline" | "forbidden" | "not-found" | "conflict" | "error";

/** Exact wire vocabulary. Nothing client-selected is added to a quote. */
export const QUOTE_PAYLOAD_KEYS = [
  "rfqId",
  "unitPrice",
  "quantity",
  "deliveryFee",
  "taxAmount",
  "leadTimeDays",
] as const;

function parseNonNegative(raw: string | undefined): number | null {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return 0;
  const value = Number(trimmed);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function parsePositive(raw: string | undefined): number | null {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** `undefined` means "omit"; `null` means "invalid". */
function parseLeadTime(raw: string | undefined): number | null | undefined {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return undefined;
  const value = Number(trimmed);
  return Number.isInteger(value) && value >= 0 ? value : null;
}

/**
 * `quantity` is taken only from the granted RFQ, never from editable draft
 * state, because the endpoint requires an exact match to the request.
 */
export function buildQuotePayload(
  rfqId: string,
  request: Pick<SupplierRequest, "requestedQty">,
  draft: QuoteDraft,
): QuoteBuildResult {
  if (!rfqId || !Number.isInteger(request.requestedQty) || request.requestedQty <= 0) {
    return { ok: false };
  }
  const unitPrice = parsePositive(draft.unitPrice);
  const deliveryFee = parseNonNegative(draft.deliveryFee);
  const taxAmount = parseNonNegative(draft.taxAmount);
  const leadTimeDays = parseLeadTime(draft.leadTime);
  if (unitPrice === null || deliveryFee === null || taxAmount === null || leadTimeDays === null) {
    return { ok: false };
  }
  return {
    ok: true,
    payload: {
      rfqId,
      unitPrice,
      quantity: request.requestedQty,
      deliveryFee,
      taxAmount,
      ...(leadTimeDays === undefined ? {} : { leadTimeDays }),
    },
  };
}

export function classifyQuoteFailure(error: unknown): QuoteFailureState {
  if (error instanceof HovinApiError) {
    if (error.status === 403) return "forbidden";
    if (error.status === 404) return "not-found";
    if (error.status === 409) return "conflict";
    if (error.status === 0 || isRetryableReceiptFailure(error)) return "offline";
    return "error";
  }
  // A transport failure is not proof that the quote was rejected.
  return "offline";
}
