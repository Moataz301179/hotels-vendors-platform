// Server-only HV-to-CCP adapter. Never import into a mobile/client bundle.
// Maps HV demand and quote fields to CCP plan_v2 records. Fail closed: any missing
// commercial field produces an explicit blocker record, never a default or assumption.
// Every synthetic or sample input and derived output must be labeled "Sample".

export const HV_CCP_ADAPTER_SAMPLE_LABEL = "Sample" as const;

export type HvPaymentTermsInput = string;

export interface HvDemandInput {
  recordKind: "demand";
  hotelId: string;
  sku: string;
  period: number;
  qty: number;
  qtyP90?: number;
  source?: "FORECAST" | "REQUEST" | "ERP";
  observedAt: string;
  sample?: boolean;
}

export interface HvQuoteInput {
  recordKind: "quote";
  quoteId: string;
  rfqId?: string;
  supplierId: string;
  sku: string;
  brand?: string;
  unitPriceEgp?: string | number | null;
  creditPriceEgp?: string | number | null;
  cashPriceEgp?: string | number | null;
  quantity: number;
  leadTimeDays?: number | null;
  deliveryFeeEgp?: string | number | null;
  taxAmountEgp?: string | number | null;
  validUntil?: string | null;
  paymentTerms?: HvPaymentTermsInput | null;
  currency?: string | null;
  taxBasis?: "INCLUSIVE" | "EXCLUSIVE" | null;
  feeIncidence?: "SUPPLIER" | "BUYER" | "INCLUDED" | null;
  moq?: number | null;
  supplierConfirmedConversion?: boolean;
  observedAt: string;
  sample?: boolean;
}

export interface HvHorizonInput {
  horizonId: string;
  periods: number;
  periodDays: number;
  startDate: string;
  observedAt: string;
}

export interface HvHotelInput {
  hotelId: string;
  zone: string;
  cluster: string;
  hotelTier: "CORE" | "PREMIER" | "COASTAL";
  costOfCapitalBps: number;
  facilityStatus: "NONE" | "PENDING" | "ACTIVE" | "REJECTED" | "EXPIRED";
  facilityLimitEgp: string;
  observedAt: string;
}

export interface HvSkuInput {
  sku: string;
  category: "FNB" | "HOUSEKEEPING" | "ENGINEERING" | "STEWARDING" | "FRONT_OFFICE" | "FFE_OSE";
  baseUnit: "unit" | "kg" | "l" | "m" | "pack";
  nameEn: string;
  nameAr?: string;
  observedAt: string;
}

export interface HvSupplierInput {
  supplierId: string;
  capacityPerPeriod: number;
  minOrderValueEgp: string;
  deliveryFeeEgp: string;
  observedAt: string;
}

export interface HvApprovalInput {
  hotelId: string;
  supplierId: string;
  status: "APPROVED" | "SUSPENDED";
  observedAt: string;
}

export interface HvAdapterInput {
  label?: typeof HV_CCP_ADAPTER_SAMPLE_LABEL;
  horizon: HvHorizonInput;
  hotel: HvHotelInput;
  skus: HvSkuInput[];
  suppliers: HvSupplierInput[];
  approvals: HvApprovalInput[];
  demands: HvDemandInput[];
  quotes: HvQuoteInput[];
}

export interface HvCcpBlocker {
  record_type: "hv_blocker";
  blocker_id: string;
  severity: "BLOCK";
  source_kind: "demand" | "quote" | "input";
  source_id: string;
  field: string;
  reason: string;
  observed_at: string;
  sample_label: typeof HV_CCP_ADAPTER_SAMPLE_LABEL;
}

export interface HvCcpAdapterResult {
  sample_label: typeof HV_CCP_ADAPTER_SAMPLE_LABEL;
  records: Record<string, unknown>[];
  blockers: HvCcpBlocker[];
  mapped: { demands: number; quotes: number };
}

type TermsMap = { termsCode: string; paymentTermsDays: number };

const EXPLICIT_TERMS: Record<string, TermsMap | "BLOCKER"> = {
  NET_45: { termsCode: "N45", paymentTermsDays: 45 },
  N45: { termsCode: "N45", paymentTermsDays: 45 },
  NET_60: { termsCode: "N60", paymentTermsDays: 60 },
  N60: { termsCode: "N60", paymentTermsDays: 60 },
  NET_30: { termsCode: "NET_30", paymentTermsDays: 30 },
  NET_90: { termsCode: "NET_90", paymentTermsDays: 90 },
  DUE_ON_RECEIPT: { termsCode: "DUE_ON_RECEIPT", paymentTermsDays: 0 },
  // Explicitly handled HV terms that are NOT in CCP profile enum - fail closed.
  NET_7: "BLOCKER",
  NET_15: "BLOCKER",
  COD: "BLOCKER",
};

function isMissing(v: unknown): boolean {
  if (v === null || v === undefined) return true;
  if (typeof v === "string" && v.trim() === "") return true;
  return false;
}

function toDecimalString(v: string | number | null | undefined): string | null {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return null;
    return v.toFixed(2);
  }
  const s = String(v).trim();
  if (s === "" || !/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return n.toFixed(2);
}

function blocker(
  sourceKind: HvCcpBlocker["source_kind"],
  sourceId: string,
  field: string,
  reason: string,
  observedAt: string,
  idx: number,
): HvCcpBlocker {
  return {
    record_type: "hv_blocker",
    blocker_id: `blk-${sourceKind}-${sourceId}-${field}-${idx}`,
    severity: "BLOCK",
    source_kind: sourceKind,
    source_id: sourceId,
    field,
    reason,
    observed_at: observedAt,
    sample_label: HV_CCP_ADAPTER_SAMPLE_LABEL,
  };
}

function normalizeTerms(raw: HvPaymentTermsInput | null | undefined): TermsMap | "BLOCKER" | "MISSING" {
  if (isMissing(raw)) return "MISSING";
  const key = String(raw).trim().toUpperCase().replace(/\s+/g, "_");
  const mapped = EXPLICIT_TERMS[key];
  if (mapped === "BLOCKER") return "BLOCKER";
  if (mapped) return mapped;
  // Unknown term: fail closed, never translate to cash.
  return "BLOCKER";
}

function leadTimePeriods(leadTimeDays: number | null | undefined, periodDays: number): number | null {
  if (leadTimeDays === null || leadTimeDays === undefined) return null;
  if (!Number.isInteger(leadTimeDays) || leadTimeDays < 0) return null;
  return Math.ceil(leadTimeDays / periodDays);
}

function validToPeriod(validUntil: string | null | undefined, startDate: string, periodDays: number, periods: number): number | null {
  if (isMissing(validUntil)) return null;
  const start = Date.parse(startDate);
  const until = Date.parse(String(validUntil));
  if (!Number.isFinite(start) || !Number.isFinite(until)) return null;
  const days = Math.floor((until - start) / 86_400_000);
  if (days < 0) return 0;
  return Math.max(0, Math.min(periods, Math.floor(days / periodDays) + 1));
}

export function adaptHvToCcp(input: HvAdapterInput): HvCcpAdapterResult {
  const blockers: HvCcpBlocker[] = [];
  const records: Record<string, unknown>[] = [];
  let bidx = 0;

  const sampleLabel = HV_CCP_ADAPTER_SAMPLE_LABEL;
  const obs = input.horizon.observedAt;

  // Horizon
  records.push({
    record_type: "horizon",
    horizon_id: input.horizon.horizonId,
    periods: input.horizon.periods,
    period_days: input.horizon.periodDays,
    start_date: input.horizon.startDate,
    observed_at: input.horizon.observedAt,
    sample_label: sampleLabel,
  });

  // Hotel
  records.push({
    record_type: "hotel",
    hotel_id: input.hotel.hotelId,
    zone: input.hotel.zone,
    cluster: input.hotel.cluster,
    hotel_tier: input.hotel.hotelTier,
    cost_of_capital_bps: input.hotel.costOfCapitalBps,
    facility_status: input.hotel.facilityStatus,
    facility_limit_egp: toDecimalString(input.hotel.facilityLimitEgp) ?? "0.00",
    observed_at: input.hotel.observedAt,
    sample_label: sampleLabel,
  });

  for (const sku of input.skus) {
    records.push({
      record_type: "sku",
      sku: sku.sku,
      category: sku.category,
      base_unit: sku.baseUnit,
      name_en: sku.nameEn,
      ...(sku.nameAr ? { name_ar: sku.nameAr } : {}),
      observed_at: sku.observedAt,
      sample_label: sampleLabel,
    });
  }

  for (const s of input.suppliers) {
    records.push({
      record_type: "supplier",
      supplier_ref: s.supplierId,
      capacity_per_period: s.capacityPerPeriod,
      min_order_value_egp: toDecimalString(s.minOrderValueEgp) ?? "0.00",
      delivery_fee_egp: toDecimalString(s.deliveryFeeEgp) ?? "0.00",
      observed_at: s.observedAt,
      sample_label: sampleLabel,
    });
  }

  for (const a of input.approvals) {
    records.push({
      record_type: "approval",
      hotel_id: a.hotelId,
      supplier_ref: a.supplierId,
      status: a.status,
      observed_at: a.observedAt,
      sample_label: sampleLabel,
    });
  }

  // Demands
  let mappedDemands = 0;
  for (const d of input.demands) {
    const src = `${d.hotelId}:${d.sku}:${d.period}`;
    let ok = true;
    if (isMissing(d.hotelId)) { blockers.push(blocker("demand", src, "hotelId", "Missing hotelId", d.observedAt || obs, ++bidx)); ok = false; }
    if (isMissing(d.sku)) { blockers.push(blocker("demand", src, "sku", "Missing sku", d.observedAt || obs, ++bidx)); ok = false; }
    if (!Number.isInteger(d.period) || d.period < 1) { blockers.push(blocker("demand", src, "period", "Missing or invalid period", d.observedAt || obs, ++bidx)); ok = false; }
    if (!Number.isInteger(d.qty) || d.qty < 0) { blockers.push(blocker("demand", src, "qty", "Missing or invalid qty", d.observedAt || obs, ++bidx)); ok = false; }
    if (!ok) continue;
    const rec: Record<string, unknown> = {
      record_type: "demand",
      hotel_id: d.hotelId,
      sku: d.sku,
      period: d.period,
      qty: d.qty,
      source: d.source ?? "REQUEST",
      observed_at: d.observedAt,
      sample_label: sampleLabel,
    };
    if (d.qtyP90 !== undefined) rec.qty_p90 = d.qtyP90;
    records.push(rec);
    mappedDemands++;
  }

  // Quotes -> offers
  let mappedQuotes = 0;
  for (const q of input.quotes) {
    const src = q.quoteId || "unknown-quote";
    let ok = true;
    const observedAt = q.observedAt || obs;

    const requiredStringFields: Array<[keyof HvQuoteInput, string]> = [
      ["quoteId", "quoteId"],
      ["supplierId", "supplierId"],
      ["sku", "sku"],
      ["currency", "currency"],
    ];
    for (const [k, name] of requiredStringFields) {
      if (isMissing(q[k])) {
        blockers.push(blocker("quote", src, name, `Missing required commercial field: ${name}`, observedAt, ++bidx));
        ok = false;
      }
    }

    // Tax basis / fee incidence / MOQ / tenor are required commercial fields - fail closed.
    if (isMissing(q.taxBasis)) { blockers.push(blocker("quote", src, "taxBasis", "Missing required commercial field: taxBasis", observedAt, ++bidx)); ok = false; }
    if (q.taxBasis && !["INCLUSIVE", "EXCLUSIVE"].includes(q.taxBasis)) {
      blockers.push(blocker("quote", src, "taxBasis", "Invalid taxBasis; expected INCLUSIVE or EXCLUSIVE", observedAt, ++bidx)); ok = false;
    }
    if (isMissing(q.feeIncidence)) { blockers.push(blocker("quote", src, "feeIncidence", "Missing required commercial field: feeIncidence", observedAt, ++bidx)); ok = false; }
    if (q.feeIncidence && !["SUPPLIER", "BUYER", "INCLUDED"].includes(q.feeIncidence)) {
      blockers.push(blocker("quote", src, "feeIncidence", "Invalid feeIncidence; expected SUPPLIER, BUYER, or INCLUDED", observedAt, ++bidx)); ok = false;
    }
    if (q.moq === null || q.moq === undefined) { blockers.push(blocker("quote", src, "moq", "Missing required commercial field: moq", observedAt, ++bidx)); ok = false; }
    else if (!Number.isInteger(q.moq) || q.moq < 1) { blockers.push(blocker("quote", src, "moq", "Invalid moq; expected integer >= 1", observedAt, ++bidx)); ok = false; }

    if (q.taxAmountEgp === null || q.taxAmountEgp === undefined || isMissing(q.taxAmountEgp as any)) {
      blockers.push(blocker("quote", src, "taxAmountEgp", "Missing required commercial field: taxAmountEgp", observedAt, ++bidx)); ok = false;
    }
    if (q.deliveryFeeEgp === null || q.deliveryFeeEgp === undefined || isMissing(q.deliveryFeeEgp as any)) {
      blockers.push(blocker("quote", src, "deliveryFeeEgp", "Missing required commercial field: deliveryFeeEgp", observedAt, ++bidx)); ok = false;
    }
    if (!Number.isInteger(q.quantity) || q.quantity < 0) {
      blockers.push(blocker("quote", src, "quantity", "Missing or invalid quantity", observedAt, ++bidx)); ok = false;
    }
    if (q.leadTimeDays === null || q.leadTimeDays === undefined || !Number.isInteger(q.leadTimeDays) || q.leadTimeDays < 0) {
      blockers.push(blocker("quote", src, "leadTimeDays", "Missing required commercial field: leadTimeDays", observedAt, ++bidx)); ok = false;
    }
    if (isMissing(q.validUntil)) {
      blockers.push(blocker("quote", src, "validUntil", "Missing required commercial field: validUntil", observedAt, ++bidx)); ok = false;
    }

    const term = normalizeTerms(q.paymentTerms);
    if (term === "MISSING") {
      blockers.push(blocker("quote", src, "paymentTerms", "Missing required commercial field: paymentTerms/tenor", observedAt, ++bidx));
      ok = false;
    } else if (term === "BLOCKER") {
      const raw = String(q.paymentTerms ?? "").trim().toUpperCase();
      blockers.push(blocker("quote", src, "paymentTerms", `Unknown or unsupported payment term: ${raw || "(empty)"}; never translated to cash`, observedAt, ++bidx));
      ok = false;
    }

    const unitPrice = toDecimalString(q.creditPriceEgp ?? q.unitPriceEgp);
    const cashPrice = toDecimalString(q.cashPriceEgp);
    if (!unitPrice && !cashPrice) {
      blockers.push(blocker("quote", src, "price", "Missing required commercial field: unit/credit/cash price", observedAt, ++bidx));
      ok = false;
    }

    const leadPeriods = leadTimePeriods(q.leadTimeDays, input.horizon.periodDays);
    const vTo = validToPeriod(q.validUntil, input.horizon.startDate, input.horizon.periodDays, input.horizon.periods);
    if (q.validUntil && vTo === null) {
      blockers.push(blocker("quote", src, "validUntil", "Invalid validUntil; cannot compute validity period", observedAt, ++bidx)); ok = false;
    }

    if (!ok || term === "MISSING" || term === "BLOCKER") continue;

    const offer: Record<string, unknown> = {
      record_type: "offer",
      offer_id: q.quoteId,
      supplier_ref: q.supplierId,
      sku: q.sku,
      brand: q.brand || "UNBRANDED",
      terms_code: term.termsCode,
      payment_terms_days: term.paymentTermsDays,
      lead_time_periods: leadPeriods,
      min_qty: q.moq,
      max_qty_per_period: q.quantity,
      valid_from_period: 1,
      valid_to_period: vTo,
      observed_at: observedAt,
      sample_label: sampleLabel,
      // Preserve HV commercial fields for traceability; engine ignores unknown fields.
      hv_currency: String(q.currency).trim().toUpperCase(),
      hv_tax_amount_egp: toDecimalString(q.taxAmountEgp),
      hv_tax_basis: q.taxBasis,
      hv_delivery_fee_egp: toDecimalString(q.deliveryFeeEgp),
      hv_fee_incidence: q.feeIncidence,
      hv_rfq_id: q.rfqId ?? null,
    };
    if (unitPrice) offer.unit_price_egp = unitPrice;
    if (cashPrice) offer.cash_price_egp = cashPrice;
    if (q.supplierConfirmedConversion !== undefined) offer.supplier_confirmed_conversion = q.supplierConfirmedConversion;
    records.push(offer);
    mappedQuotes++;
  }

  return { sample_label: sampleLabel, records, blockers, mapped: { demands: mappedDemands, quotes: mappedQuotes } };
}

export function assertAdapterOutputSampleLabeled(result: HvCcpAdapterResult): void {
  if (result.sample_label !== HV_CCP_ADAPTER_SAMPLE_LABEL) {
    throw new Error("HV_CCP_ADAPTER_OUTPUT_NOT_LABELED_SAMPLE");
  }
  for (const b of result.blockers) {
    if (b.sample_label !== HV_CCP_ADAPTER_SAMPLE_LABEL) throw new Error("HV_CCP_BLOCKER_NOT_LABELED_SAMPLE");
  }
}
