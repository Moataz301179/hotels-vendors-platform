import assert from "node:assert/strict";
import test from "node:test";
import { adaptHvToCcp, assertAdapterOutputSampleLabeled, HV_CCP_ADAPTER_SAMPLE_LABEL } from "./hv_ccp_adapter.ts";

function baseInput() {
  return {
    label: HV_CCP_ADAPTER_SAMPLE_LABEL,
    horizon: { horizonId: "H-SAMPLE-1", periods: 4, periodDays: 7, startDate: "2026-12-01T00:00:00Z", observedAt: "2026-12-01T00:00:00Z" },
    hotel: { hotelId: "HTL-SAMPLE", zone: "Z1", cluster: "CAIRO_5S", hotelTier: "CORE", costOfCapitalBps: 2200, facilityStatus: "NONE", facilityLimitEgp: "0.00", observedAt: "2026-12-01T00:00:00Z" },
    skus: [{ sku: "SKU-SAMPLE-1", category: "FNB", baseUnit: "kg", nameEn: "Sample Tomatoes", observedAt: "2026-12-01T00:00:00Z" }],
    suppliers: [{ supplierId: "SUP-SAMPLE-1", capacityPerPeriod: 500, minOrderValueEgp: "0.00", deliveryFeeEgp: "150.00", observedAt: "2026-12-01T00:00:00Z" }],
    approvals: [{ hotelId: "HTL-SAMPLE", supplierId: "SUP-SAMPLE-1", status: "APPROVED", observedAt: "2026-12-01T00:00:00Z" }],
    demands: [{ recordKind: "demand", hotelId: "HTL-SAMPLE", sku: "SKU-SAMPLE-1", period: 1, qty: 100, source: "REQUEST", observedAt: "2026-12-01T00:00:00Z", sample: true }],
    quotes: [{
      recordKind: "quote", quoteId: "Q-SAMPLE-1", rfqId: "RFQ-SAMPLE-1", supplierId: "SUP-SAMPLE-1", sku: "SKU-SAMPLE-1", brand: "SampleBrand",
      unitPriceEgp: "18.20", creditPriceEgp: "18.20", cashPriceEgp: "16.40", quantity: 200, leadTimeDays: 2, deliveryFeeEgp: "150.00", taxAmountEgp: "0.00",
      validUntil: "2026-12-20T00:00:00Z", paymentTerms: "NET_60", currency: "EGP", taxBasis: "EXCLUSIVE", feeIncidence: "BUYER", moq: 1,
      supplierConfirmedConversion: true, observedAt: "2026-12-01T00:00:00Z", sample: true,
    }],
  };
}

test("maps HV demand and quote fields to CCP records with Sample labels", () => {
  const result = adaptHvToCcp(baseInput());
  assert.equal(result.sample_label, HV_CCP_ADAPTER_SAMPLE_LABEL);
  assertAdapterOutputSampleLabeled(result);
  assert.equal(result.blockers.length, 0);
  assert.equal(result.mapped.demands, 1);
  assert.equal(result.mapped.quotes, 1);

  const demand = result.records.find((r) => r.record_type === "demand");
  assert.ok(demand);
  assert.equal(demand.hotel_id, "HTL-SAMPLE");
  assert.equal(demand.sku, "SKU-SAMPLE-1");
  assert.equal(demand.qty, 100);
  assert.equal(demand.sample_label, HV_CCP_ADAPTER_SAMPLE_LABEL);

  const offer = result.records.find((r) => r.record_type === "offer");
  assert.ok(offer);
  assert.equal(offer.offer_id, "Q-SAMPLE-1");
  assert.equal(offer.supplier_ref, "SUP-SAMPLE-1");
  assert.equal(offer.unit_price_egp, "18.20");
  assert.equal(offer.cash_price_egp, "16.40");
  assert.equal(offer.max_qty_per_period, 200);
  assert.equal(offer.lead_time_periods, 1); // 2 days / 7 day period ceil
  assert.equal(offer.min_qty, 1);
  assert.equal(offer.terms_code, "N60");
  assert.equal(offer.payment_terms_days, 60);
  assert.equal(offer.hv_tax_amount_egp, "0.00");
  assert.equal(offer.hv_tax_basis, "EXCLUSIVE");
  assert.equal(offer.hv_delivery_fee_egp, "150.00");
  assert.equal(offer.hv_fee_incidence, "BUYER");
  assert.equal(offer.hv_currency, "EGP");
  assert.equal(offer.sample_label, HV_CCP_ADAPTER_SAMPLE_LABEL);
});

test("missing commercial fields produce explicit blockers, never defaults", () => {
  const input = baseInput();
  delete input.quotes[0].taxAmountEgp;
  delete input.quotes[0].deliveryFeeEgp;
  delete input.quotes[0].taxBasis;
  delete input.quotes[0].feeIncidence;
  input.quotes[0].moq = null;
  input.quotes[0].currency = "";
  input.quotes[0].leadTimeDays = null;
  input.quotes[0].validUntil = null;

  const result = adaptHvToCcp(input);
  assert.equal(result.mapped.quotes, 0);
  assert.ok(result.blockers.length >= 8);
  const fields = result.blockers.map((b) => b.field);
  for (const f of ["taxAmountEgp", "deliveryFeeEgp", "taxBasis", "feeIncidence", "moq", "currency", "leadTimeDays", "validUntil"]) {
    assert.ok(fields.includes(f), `expected blocker for ${f}`);
  }
  assert.ok(result.blockers.every((b) => b.severity === "BLOCK"));
  assert.ok(result.blockers.every((b) => b.record_type === "hv_blocker"));
  assert.ok(result.blockers.every((b) => b.sample_label === HV_CCP_ADAPTER_SAMPLE_LABEL));
  assert.equal(result.records.filter((r) => r.record_type === "offer").length, 0);
});

test("payment terms are explicit: NET_7/NET_15/COD/unknown block; NET_45 maps; no cash translation", () => {
  const terms = ["NET_7", "NET_15", "COD", "SOMETHING_ELSE"];
  for (const paymentTerms of terms) {
    const input = baseInput();
    input.quotes[0].paymentTerms = paymentTerms;
    const result = adaptHvToCcp(input);
    assert.equal(result.mapped.quotes, 0, paymentTerms);
    const termBlocker = result.blockers.find((b) => b.field === "paymentTerms");
    assert.ok(termBlocker, paymentTerms);
    assert.match(termBlocker.reason, /never translated to cash/);
  }

  const ok = baseInput();
  ok.quotes[0].paymentTerms = "NET_45";
  const res = adaptHvToCcp(ok);
  assert.equal(res.blockers.length, 0);
  const offer = res.records.find((r) => r.record_type === "offer");
  assert.equal(offer.terms_code, "N45");
  assert.equal(offer.payment_terms_days, 45);
});

test("missing tenor is a blocker and never defaults to cash", () => {
  const input = baseInput();
  input.quotes[0].paymentTerms = null;
  const result = adaptHvToCcp(input);
  assert.equal(result.mapped.quotes, 0);
  const b = result.blockers.find((x) => x.field === "paymentTerms");
  assert.ok(b);
  assert.match(b.reason, /tenor|paymentTerms/i);
});
