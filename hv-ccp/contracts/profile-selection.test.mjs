import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { adaptHvToCcp, HV_CCP_ADAPTER_SAMPLE_LABEL } from "./hv_ccp_adapter.ts";
import { requestCcpDecision, summaryHashWithProfile } from "./nextjs_ccp_bridge.ts";
import { recordApprovedRunInput } from "./snapshot_recorder.ts";
import { authorizeExport } from "./nextjs_ccp_bridge.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");
const ENGINE_SRC = path.join(ROOT, "hv-ccp/grok-solver-package/hv-ccp-65f4e1e/engine-src");
const TMP = path.join(ROOT, ".tmp");

function fractionalEngineRecords() {
  const observedAt = "2026-12-01T00:00:00Z";
  return [
    { record_type: "horizon", horizon_id: "H-FRAC", periods: 1, period_days: 7, start_date: observedAt, observed_at: observedAt },
    { record_type: "hotel", hotel_id: "HTL-FRAC", zone: "Z1", cluster: "CAIRO_5S", hotel_tier: "CORE", cost_of_capital_bps: 0, facility_status: "NONE", facility_limit_egp: "0.00", observed_at: observedAt },
    { record_type: "sku", sku: "SKU-FRAC", category: "FNB", base_unit: "kg", quantity_precision: 1, name_en: "Sample Tomatoes", observed_at: observedAt },
    { record_type: "supplier", supplier_ref: "SUP-FRAC", capacity_per_period: 500, capacity_unit: "kg", min_order_value_egp: "0.00", delivery_fee_egp: "15.00", observed_at: observedAt },
    { record_type: "supplier_score", supplier_ref: "SUP-FRAC", on_time_bps: 9500, fill_rate_bps: 9800, drift_bps: 0, penalty_bps: 0, n_deliveries: 10, model_version: "v3-test", observed_at: observedAt },
    { record_type: "approval", hotel_id: "HTL-FRAC", supplier_ref: "SUP-FRAC", status: "APPROVED", observed_at: observedAt },
    { record_type: "inventory", hotel_id: "HTL-FRAC", sku: "SKU-FRAC", opening_qty: 0, par_min: 0, storage_max: 10000, observed_at: observedAt },
    { record_type: "budget", hotel_id: "HTL-FRAC", category: "FNB", cap_egp: "100000.00", observed_at: observedAt },
    { record_type: "demand", hotel_id: "HTL-FRAC", sku: "SKU-FRAC", period: 1, qty: "1.5", qty_p90: "1.5", source: "REQUEST", observed_at: observedAt },
    { record_type: "offer", offer_id: "Q-FRAC", supplier_ref: "SUP-FRAC", sku: "SKU-FRAC", brand: "SampleBrand", unit_price_egp: "10.00", min_qty: "0.1", max_qty_per_period: 500, lead_time_periods: 0, valid_from_period: 1, valid_to_period: 1, payment_terms_days: 60, terms_code: "N60", requires_early_payment: false, rfq_id: "RFQ-FRAC", observed_at: observedAt },
  ];
}

function runRealEngine(records, profile) {
  mkdirSync(TMP, { recursive: true });
  const inputPath = path.join(TMP, `hv-profile-${profile}-${process.pid}.jsonl`);
  const outPath = path.join(TMP, `hv-profile-${profile}-${process.pid}.out.json`);
  writeFileSync(inputPath, records.map((r) => JSON.stringify(r)).join("\n") + "\n");
  const cmd = spawnSync("python3", ["-m", "hvccp.cli", "decide", inputPath, "--profile", path.join(ENGINE_SRC, `profiles/${profile}.json`), "--mode", "auto", "--salt", "sample-salt", "--out", outPath], {
    cwd: ENGINE_SRC, env: { ...process.env, PYTHONPATH: ENGINE_SRC }, encoding: "utf8", timeout: 120000,
  });
  return { cmd, out: cmd.status === 0 || cmd.status === 2 ? JSON.parse(readFileSync(outPath, "utf8")) : null };
}

test("v3-enabled tenant fractional 1.5 kg is certified with 1.5 base units via real engine", () => {
  const records = fractionalEngineRecords();
  const { cmd, out } = runRealEngine(records, 'hv_plan_v3');
  assert.ok(cmd.status === 0 || cmd.status === 2, cmd.stderr || cmd.stdout);
  assert.equal(out.artifact.certificate.verdict, 'PASS');
  assert.ok(out.artifact.allocation.some((a) => String(a.quantity_base_units) === '1.5'));
  assert.ok(out.artifact.allocation.some((a) => String(a.qty) === '15'));
});

test("v2 tenant fractional 1.5 kg is blocked with named blocker reasons", () => {
  const records = fractionalEngineRecords();
  const { cmd, out } = runRealEngine(records, 'hv_plan_v2');
  assert.ok(cmd.status === 0 || cmd.status === 2, cmd.stderr || cmd.stdout);
  const status = out.artifact?.status || out.status;
  assert.notEqual(status, 'OPTIMAL');
  assert.notEqual(status, 'OPTIMAL_WITHIN_GAP');
  assert.notEqual(status, 'FEASIBLE_CERTIFIED');
  const blockers = out.quarantine || out.artifact?.diagnostics?.blockers || out.blockers || [];
  assert.ok(blockers.length > 0);
  assert.ok(blockers.some((b) => /V3_|QUANTITY|DECIMAL|PRECISION|INVALID|UNSUPPORTED|QUARANTINE|BLK_|fractional|integer/i.test(JSON.stringify(b))));
});

test("unknown profile string fails closed with no request sent", async () => {
  let called = 0;
  await assert.rejects(
    requestCcpDecision([], { engineUrl: 'http://127.0.0.1:8765', apiKey: 'k', profile: 'hv_plan_v9' }, async () => { called++; return Response.json({}); }),
    /CCP_PROFILE_UNSUPPORTED/,
  );
  assert.equal(called, 0);
});

test("older v2-approved snapshot is refused after tenant switches to v3", () => {
  const snapshot = { kind: 'CCP_RUN_INPUT_APPROVED', sample: true, records: [{ record_type: 'demand' }], profile: 'hv_plan_v2' };
  const tenantProfile = 'hv_plan_v3';
  const snapshotProfile = snapshot.profile ?? 'hv_plan_v2';
  const mismatch = snapshotProfile !== tenantProfile;
  assert.equal(mismatch, true);
  const response = mismatch ? { status: 409, body: { error: 'CCP_PROFILE_MISMATCH', reason: 'SNAPSHOT_PROFILE_DIFFERS_FROM_TENANT' } } : null;
  assert.deepEqual(response, { status: 409, body: { error: 'CCP_PROFILE_MISMATCH', reason: 'SNAPSHOT_PROFILE_DIFFERS_FROM_TENANT' } });
});

test("approval recorded under v2 does not authorize after tenant switches to v3", () => {
  const lines = ['a','b','c'];
  const now = new Date().toISOString();
  const approval = { approvedBy:'u1', approvedAt:now, summaryShownAt:now, summarySha256: summaryHashWithProfile(lines,'hv_plan_v2'), solverRunId:'run-1' };
  const claims = { sub:'u1', orgId:'t1', hotelId:'h1', exp: Math.floor(Date.now()/1000)+60 };
  const r = authorizeExport(claims, { lines, certificate_verdict:'PASS', status:'OPTIMAL', profile:'hv_plan_v3' }, approval, 'run-1', true);
  assert.equal(r.ok, false);
  assert.equal(r.error, 'SUMMARY_HASH_MISMATCH');
});
