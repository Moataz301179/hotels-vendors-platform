/**
 * Dual-Price Engine — Credit Price / Cash Price / Buffer.
 *
 * Money model (locked by the owner):
 *   CREDIT PRICE  — what the HOTEL pays on terms (e.g. 90 days @ 0%).
 *   CASH PRICE    — what the SUPPLIER receives in 48h from the licensed funder.
 *   BUFFER        — the spread between them, i.e. the funder's cost of capital.
 *                   Credit 100 vs Cash 88 → buffer 12%.
 *
 * HV never lends and never holds cash. The platform negotiates on the CASH
 * price only for the 48h automation, records the spread, and routes the
 * instruction to the licensed funder.
 *
 * Automation rules (backend enforces; UI only displays):
 *   R1 · Supplier gave BOTH prices → buffer = (credit − cash) / credit.
 *        If buffer < 8% → BLOCK factoring (insufficient spread to be viable).
 *   R2 · Supplier gave ONLY a credit price → convert credit → cash at the
 *        agreed 12% buffer (cash = credit × 0.88) and REQUIRE supplier
 *        confirmation before factoring proceeds.
 *   R3 · Supplier gave ONLY a cash price → no factoring; cash path applies.
 *   R4 · ETA UUID must be bound and ACCEPTED; facility APPROVED/ACTIVE.
 *        (Enforced by the factoring gate; this engine computes the prices.)
 *
 * All arithmetic is integer basis points / exact decimal — no float drift.
 */

/**
 * Fallback defaults only. Every caller must read the settings-backed values via
 * `getDualPriceBufferSettings` in `lib/fintech/buffer-settings.ts` and pass them
 * into `resolveDualPrice` explicitly. These constants exist so existing tests
 * and callers keep working without a settings row; they are not the live source.
 */
export const BUFFER_DEFAULT_RATE_BPS = 1_200; // 12.0% — conversion buffer fallback
export const BUFFER_BLOCK_THRESHOLD_BPS = 800; // 8.0% — minimum buffer fallback

export class DualPriceEngineError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DualPriceEngineError";
  }
}

const BPS = 10_000;

function validateAmount(value: number | null | undefined, field: string): bigint {
  if (value == null) throw new DualPriceEngineError(`${field}_REQUIRED`);
  if (typeof value !== "number" || !Number.isFinite(value)) throw new DualPriceEngineError(`${field}_MUST_BE_FINITE`);
  if (value < 0) throw new DualPriceEngineError(`${field}_CANNOT_BE_NEGATIVE`);
  return BigInt(Math.round(value * 100)); // EGP → integer cents
}

function toEgp(cents: bigint): number {
  return Number(cents) / 100;
}

export type PriceScenario = "BOTH_PRICES" | "CREDIT_ONLY" | "CASH_ONLY";

/** Settings-derived buffers. Defaults match the fallback constants. */
export interface DualPriceBufferSettingsInput {
  conversionBufferBps: number;
  minFactorBufferBps: number;
}

export interface DualPriceInput {
  /** Supplier-submitted credit price (what the hotel pays on terms). */
  supplierCreditPrice: number | null;
  /** Supplier-submitted cash price (what the supplier receives in 48h). */
  supplierCashPrice: number | null;
  /** Supplier confirmed the credit → cash conversion at the configured buffer. */
  supplierConfirmedConversion?: boolean;
  /** Settings-backed buffers. Falls back to the code constants when omitted. */
  bufferSettings?: DualPriceBufferSettingsInput;
}

export interface DualPriceResult {
  scenario: PriceScenario;
  creditPrice: number | null;
  cashPrice: number | null;
  /** Converted cash price when only a credit price was given. */
  convertedCashPrice: number | null;
  /** Actual buffer between credit and cash, in basis points. */
  resolvedBufferBps: number | null;
  bufferAmount: number;
  /** Which price the 48h automation negotiates on (always the cash price). */
  automationPrice: number;
  automationPriceBasis: "cash_price" | "converted_cash" | "none";
  /** R1/R2/R3 outcome. */
  factorable: boolean;
  blockingGate: "BUFFER_TOO_LOW" | "SUPPLIER_CONFIRMATION_REQUIRED" | "CASH_ONLY" | "NONE";
  reason: string;
}

/**
 * Resolve the dual price for one product line.
 * Pure function — no database, no clock, no side effects.
 */
export function resolveDualPrice(input: DualPriceInput): DualPriceResult {
  const conversionBps = input.bufferSettings?.conversionBufferBps ?? BUFFER_DEFAULT_RATE_BPS;
  const minBps = input.bufferSettings?.minFactorBufferBps ?? BUFFER_BLOCK_THRESHOLD_BPS;
  if (minBps > conversionBps) {
    throw new DualPriceEngineError("BUFFER_SETTINGS_INVALID_MIN_EXCEEDS_CONVERSION");
  }
  const hasCredit = input.supplierCreditPrice != null;
  const hasCash = input.supplierCashPrice != null;

  if (!hasCredit && !hasCash) {
    throw new DualPriceEngineError("EITHER_CREDIT_PRICE_OR_CASH_PRICE_REQUIRED");
  }

  // R3 · Cash only → no factoring, automation negotiates on the cash price.
  if (!hasCredit) {
    const cashCents = validateAmount(input.supplierCashPrice, "supplierCashPrice");
    return {
      scenario: "CASH_ONLY",
      creditPrice: null,
      cashPrice: toEgp(cashCents),
      convertedCashPrice: null,
      resolvedBufferBps: null,
      bufferAmount: 0,
      automationPrice: toEgp(cashCents),
      automationPriceBasis: "cash_price",
      factorable: false,
      blockingGate: "CASH_ONLY",
      reason: "Supplier submitted a CASH price only — cash path applies; no factoring on this line.",
    };
  }

  const creditCents = validateAmount(input.supplierCreditPrice, "supplierCreditPrice");

  // R2 · Credit only → convert at the 12% buffer, require supplier confirmation.
  if (!hasCash) {
    const convertedCents = (creditCents * BigInt(BPS - conversionBps)) / BigInt(BPS);
    const bufferAmountCents = creditCents - convertedCents;
    const confirmed = input.supplierConfirmedConversion === true;
    return {
      scenario: "CREDIT_ONLY",
      creditPrice: toEgp(creditCents),
      cashPrice: null,
      convertedCashPrice: toEgp(convertedCents),
      resolvedBufferBps: conversionBps,
      bufferAmount: toEgp(bufferAmountCents),
      automationPrice: toEgp(convertedCents),
      automationPriceBasis: "converted_cash",
      factorable: confirmed,
      blockingGate: confirmed ? "NONE" : "SUPPLIER_CONFIRMATION_REQUIRED",
      reason: confirmed
        ? "Credit-only price converted at the 12% buffer; supplier confirmed — automation negotiates on the converted cash price."
        : "Credit-only price requires conversion at the 12% buffer and supplier confirmation before factoring.",
    };
  }

  // R1 · Both prices → buffer is the real spread; block below 8%.
  const cashCents = validateAmount(input.supplierCashPrice, "supplierCashPrice");
  if (cashCents > creditCents) {
    throw new DualPriceEngineError("CASH_PRICE_EXCEEDS_CREDIT_PRICE");
  }
  const resolvedBufferBps = creditCents > BigInt(0) ? Number(((creditCents - cashCents) * BigInt(BPS)) / creditCents) : 0;
  const bufferAmountCents = creditCents - cashCents;
  const viable = resolvedBufferBps >= minBps;
  return {
    scenario: "BOTH_PRICES",
    creditPrice: toEgp(creditCents),
    cashPrice: toEgp(cashCents),
    convertedCashPrice: null,
    resolvedBufferBps,
    bufferAmount: toEgp(bufferAmountCents),
    automationPrice: toEgp(cashCents),
    automationPriceBasis: "cash_price",
    factorable: viable,
    blockingGate: viable ? "NONE" : "BUFFER_TOO_LOW",
    reason: viable
      ? `Both prices supplied; buffer ${resolvedBufferBps} bps ≥ ${minBps} bps minimum — factoring viable on the cash price.`
      : `Buffer ${resolvedBufferBps} bps is below the ${minBps} bps factoring minimum — blocked.`,
  };
}

export interface AutomationDecision {
  /** May the 48h supplier-payment automation proceed on this line? */
  proceed: boolean;
  priceBasis: "cash_price" | "converted_cash" | "none";
  automationPrice: number;
  creditPrice: number | null;
  cashPrice: number | null;
  convertedCashPrice: number | null;
  resolvedBufferBps: number | null;
  bufferAmount: number;
  blockingGate: DualPriceResult["blockingGate"];
  reason: string;
}

/**
 * The 48h automation entry point. Given the supplier's submitted prices and
 * confirmation flag, returns whether the automation may proceed and on which
 * price. Never returns a payment — only the negotiation basis.
 */
export function decideAutomation(input: DualPriceInput): AutomationDecision {
  const r = resolveDualPrice(input);
  return {
    proceed: r.factorable,
    priceBasis: r.automationPriceBasis,
    automationPrice: r.automationPrice,
    creditPrice: r.creditPrice,
    cashPrice: r.cashPrice,
    convertedCashPrice: r.convertedCashPrice,
    resolvedBufferBps: r.resolvedBufferBps,
    bufferAmount: r.bufferAmount,
    blockingGate: r.blockingGate,
    reason: r.reason,
  };
}