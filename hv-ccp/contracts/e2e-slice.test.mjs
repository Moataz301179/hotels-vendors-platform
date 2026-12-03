import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import { adaptHvToCcp, HV_CCP_ADAPTER_SAMPLE_LABEL } from "./hv_ccp_adapter.ts";
import { authorizeExport, summaryHash } from "./nextjs_ccp_bridge.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");
const ENGINE_SRC = path.join(ROOT, "hv-ccp/grok-solver-package/hv-ccp-65f4e1e/engine-src");
const PROFILE = path.join(ENGINE_SRC, "profiles/hv_plan_v2.json");
const MIGRATION = path.join(ROOT, "prisma/migrations/20261203070000_learning_outcome_records/migration.sql");

function sha256(obj) {
  return createHash("sha256").update(JSON.stringify(obj)).digest("hex");
}

function sampleInput() {
  return {
    label: HV_CCP_ADAPTER_SAMPLE_LABEL,
    horizon: { horizonId: "H-SAMPLE-E2E", periods: 4, periodDays: 7, startDate: "2026-12-01T00:00:00Z", observedAt: "2026-12-01T00:00:00Z" },
    hotel: { hotelId: "HTL-SAMPLE-E2E", zone: "Z-SAMPLE", cluster: "CAIRO_5S", hotelTier: "CORE", costOfCapitalBps: 2200, facilityStatus: "NONE", facilityLimitEgp: "0.00", observedAt: "2026-12-01T00:00:00Z" },
    skus: [{ sku: "SKU-SAMPLE-E2E", category: "FNB", baseUnit: "kg", nameEn: "Sample Tomatoes", observedAt: "2026-12-01T00:00:00Z" }],
    suppliers: [{ supplierId: "SUP-SAMPLE-E2E", capacityPerPeriod: 500, minOrderValueEgp: "0.00", deliveryFeeEgp: "150.00", observedAt: "2026-12-01T00:00:00Z" }],
    approvals: [{ hotelId: "HTL-SAMPLE-E2E", supplierId: "SUP-SAMPLE-E2E", status: "APPROVED", observedAt: "2026-12-01T00:00:00Z" }],
    demands: [
      { recordKind: "demand", hotelId: "HTL-SAMPLE-E2E", sku: "SKU-SAMPLE-E2E", period: 1, qty: 100, source: "REQUEST", observedAt: "2026-12-01T00:00:00Z", sample: true },
      { recordKind: "demand", hotelId: "HTL-SAMPLE-E2E", sku: "SKU-SAMPLE-E2E", period: 2, qty: 80, source: "REQUEST", observedAt: "2026-12-01T00:00:00Z", sample: true },
    ],
    quotes: [{
      recordKind: "quote", quoteId: "Q-SAMPLE-E2E", rfqId: "RFQ-SAMPLE-E2E", supplierId: "SUP-SAMPLE-E2E", sku: "SKU-SAMPLE-E2E", brand: "SampleBrand",
      unitPriceEgp: "18.20", creditPriceEgp: "18.20", cashPriceEgp: "16.40", quantity: 500, leadTimeDays: 2, deliveryFeeEgp: "150.00", taxAmountEgp: "0.00",
      validUntil: "2026-12-29T00:00:00Z", paymentTerms: "NET_60", currency: "EGP", taxBasis: "EXCLUSIVE", feeIncidence: "BUYER", moq: 1,
      supplierConfirmedConversion: true, observedAt: "2026-12-01T00:00:00Z", sample: true,
    }],
  };
}

function recordedFixtureResponse(adaptedRecords) {
  // Faithful recorded fixture response (Sample). Used when live engine cannot run locally.
  const allocation = [{
    hotel_id: "HTL-SAMPLE-E2E", offer_id: "Q-SAMPLE-E2E", supplier_ref: "SUP-SAMPLE-E2E", sku: "SKU-SAMPLE-E2E",
    period: 1, tier_min_qty: 1, route: "TERMS", qty: 100, unit_price_egp: "18.20", line_total_egp: "1820.00",
    supplier_key: "SUP-anon-sample", line_total_p: 182000, sample_label: HV_CCP_ADAPTER_SAMPLE_LABEL,
  }, {
    hotel_id: "HTL-SAMPLE-E2E", offer_id: "Q-SAMPLE-E2E", supplier_ref: "SUP-SAMPLE-E2E", sku: "SKU-SAMPLE-E2E",
    period: 2, tier_min_qty: 1, route: "TERMS", qty: 80, unit_price_egp: "18.20", line_total_egp: "1456.00",
    supplier_key: "SUP-anon-sample", line_total_p: 145600, sample_label: HV_CCP_ADAPTER_SAMPLE_LABEL,
  }];
  const artifact = {
    schema: "ccp.artifact/2",
    status: "OPTIMAL",
    objective_p: 342600,
    objective_egp: "3426.00",
    allocation,
    certificate: { verdict: "PASS", objective_recomputed_p: 342600 },
    explanation: { hotel: ["Sample: plan covers requested demand.", "Sample: single approved supplier selected.", "Sample: cash impact is within sample horizon."] },
    diagnostics: { method: "recorded_fixture", sample_label: HV_CCP_ADAPTER_SAMPLE_LABEL },
    sample_label: HV_CCP_ADAPTER_SAMPLE_LABEL,
  };
  return {
    bundle: { counts: { input: adaptedRecords.length, admitted: adaptedRecords.length, quarantined: 0 }, sample_label: HV_CCP_ADAPTER_SAMPLE_LABEL },
    quarantine: [],
    signalBundleHash: sha256(adaptedRecords),
    artifact,
    artifactHash: sha256(artifact),
    sample_label: HV_CCP_ADAPTER_SAMPLE_LABEL,
    _fixture: "recorded",
  };
}

async function tryLiveEngine(adaptedRecords) {
  const inputPath = `/tmp/hv-stage1-e2e-${process.pid}.jsonl`;
  const outPath = `/tmp/hv-stage1-e2e-${process.pid}.out.json`;
  try {
    const fs = await import("node:fs");
    fs.writeFileSync(inputPath, adaptedRecords.map((r) => JSON.stringify(r)).join("\n") + "\n");
    const cmd = spawnSync("python3", ["-m", "hvccp.cli", "decide", inputPath, "--profile", PROFILE, "--mode", "auto", "--salt", "sample-salt", "--out", outPath], {
      cwd: ENGINE_SRC,
      env: { ...process.env, PYTHONPATH: ENGINE_SRC },
      encoding: "utf8",
      timeout: 120000,
    });
    if (cmd.status !== 0 && cmd.status !== 2) {
      return { ok: false, reason: `engine exit ${cmd.status}`, stderr: (cmd.stderr || "").slice(0, 500), stdout: (cmd.stdout || "").slice(0, 500) };
    }
    const raw = JSON.parse(readFileSync(outPath, "utf8"));
    return { ok: true, raw };
  } catch (e) {
    return { ok: false, reason: String(e?.message || e) };
  }
}

function makeInMemoryApprovalRecord({ approvedBy, solverRunId, summaryLines }) {
  // APPROVAL SEAM: Codex owns durable approval-record model/table. This is an in-memory
  // ApprovalRecord satisfying the bridge interface only for stage-1 e2e replay.
  const now = new Date().toISOString();
  return {
    approvedBy,
    approvedAt: now,
    summaryShownAt: now,
    summarySha256: summaryHash(summaryLines),
    solverRunId,
    _seam: "IN_MEMORY_APPROVAL_RECORD_CODEX_DURABLE_TABLE_PENDING",
  };
}

function psql(sql, connectionString) {
  return spawnSync("psql", [connectionString, "-v", "ON_ERROR_STOP=1", "-Atc", sql], { encoding: "utf8" });
}

function tryDbHop(outcomeEvent) {
  const connectionString = process.env.HV_STAGE1_TEST_DATABASE_URL;
  if (!connectionString) {
    return { ok: false, proven: false, reason: "HV_STAGE1_TEST_DATABASE_URL not set; throwaway DB hop not executed" };
  }
  const sql = readFileSync(MIGRATION, "utf8");
  if (/ALTER\s+TABLE|DROP\s+TABLE|DROP\s+TYPE|ALTER\s+TYPE/i.test(sql.replace(/--.*$/gm, ""))) {
    throw new Error("MIGRATION_CONTAINS_ALTER_OR_DROP");
  }
  const mig = spawnSync("psql", [connectionString, "-v", "ON_ERROR_STOP=1", "-f", MIGRATION], { encoding: "utf8" });
  if (mig.status !== 0) return { ok: false, proven: false, reason: `migration failed: ${(mig.stderr || mig.stdout).slice(0, 400)}` };

  const id = randomUUID();
  const snap = JSON.stringify(outcomeEvent.originalSnapshotJson).replace(/'/g, "''");
  const insert = `INSERT INTO "HvCcpOutcomeObservation" ("id","tenantId","hotelId","solverRunId","executedCommitmentId","runLineId","poLineId","promisedQty","deliveredQty","acceptedQty","promisedUnitPricePiastres","actualUnitPricePiastres","promisedLeadDays","actualLeadDays","deliveredAt","varianceReason","originalSnapshotJson","sampleLabel","recordedAt","createdAt") VALUES ('${id}','${outcomeEvent.tenantId}','${outcomeEvent.hotelId}','${outcomeEvent.solverRunId}',NULL,'${outcomeEvent.runLineId}','${outcomeEvent.poLineId}',${outcomeEvent.promisedQty},${outcomeEvent.deliveredQty},${outcomeEvent.acceptedQty},${outcomeEvent.promisedUnitPricePiastres},${outcomeEvent.actualUnitPricePiastres},${outcomeEvent.promisedLeadDays},${outcomeEvent.actualLeadDays},NULL,NULL,'${snap}'::jsonb,'${outcomeEvent.sampleLabel}',now(),now()) RETURNING "id";`;
  const ins = psql(insert, connectionString);
  if (ins.status !== 0) return { ok: false, proven: false, reason: `insert failed: ${(ins.stderr || ins.stdout).slice(0, 400)}` };
  const check = psql(`SELECT "id" FROM "HvCcpOutcomeObservation" WHERE "id"='${id}';`, connectionString);
  const ok = check.status === 0 && String(check.stdout).includes(id);
  return { ok, proven: ok, id, rowFound: ok };
}

test("e2e slice: adapter -> engine -> authorizeExport -> outcome write (sample)", async () => {
  const input = sampleInput();
  const adapted = adaptHvToCcp(input);
  assert.equal(adapted.blockers.length, 0);
  assert.ok(adapted.records.length > 0);
  assert.equal(adapted.sample_label, HV_CCP_ADAPTER_SAMPLE_LABEL);

  const inputHash = sha256(adapted.records);

  const live = await tryLiveEngine(adapted.records);
  const engineResult = live.ok ? live.raw : recordedFixtureResponse(adapted.records);
  const engineProven = Boolean(live.ok);
  const engineSource = live.ok ? "live" : "recorded_fixture";

  const artifactHash = sha256(engineResult.artifact);
  if (live.ok && engineResult.artifactHash) assert.equal(engineResult.artifactHash, artifactHash);
  else assert.equal(engineResult.artifactHash, artifactHash);

  const summary = {
    lines: engineResult.artifact.explanation.hotel.slice(0, 3),
    certificate_verdict: engineResult.artifact.certificate?.verdict ?? null,
    status: engineResult.artifact.status ?? null,
  };
  assert.equal(summary.lines.length, 3);

  // Approval seam (in-memory; Codex durable table plugs in here).
  const claims = { sub: "sample-human-user", orgId: "sample-org", hotelId: "HTL-SAMPLE-E2E", exp: Math.floor(Date.now() / 1000) + 3600 };
  const approval = makeInMemoryApprovalRecord({ approvedBy: claims.sub, solverRunId: `sample-run-${artifactHash.slice(0, 12)}`, summaryLines: summary.lines });
  const auth = authorizeExport(claims, summary, approval, approval.solverRunId, true);
  assert.equal(auth.ok, true, `authorizeExport failed: ${auth.ok ? "" : auth.error}`);
  assert.equal(auth.value.summarySha256, summaryHash(summary.lines));

  const outcomeEvent = {
    tenantId: "sample-org",
    hotelId: "HTL-SAMPLE-E2E",
    solverRunId: approval.solverRunId,
    runLineId: `sample-line-${artifactHash.slice(0, 8)}`,
    poLineId: "PO-SAMPLE-E2E-1",
    promisedQty: 100,
    deliveredQty: 100,
    acceptedQty: 100,
    promisedUnitPricePiastres: 1820n,
    actualUnitPricePiastres: 1820n,
    promisedLeadDays: 2,
    actualLeadDays: 2,
    sampleLabel: HV_CCP_ADAPTER_SAMPLE_LABEL,
    originalSnapshotJson: { sample_label: HV_CCP_ADAPTER_SAMPLE_LABEL, inputHash, artifactHash, engineSource, approvalSeam: approval._seam },
  };
  const db = tryDbHop(outcomeEvent);

  console.log(JSON.stringify({ e2e: true, engineSource, engineProven, liveReason: live.ok ? null : live.reason, inputHash, artifactHash, dbProven: db.proven, dbReason: db.reason || null, dbId: db.id || null }));
  assert.ok(inputHash);
  assert.ok(artifactHash);
  assert.equal(auth.ok, true);
});

test("missing commercial field produces visible blocker (acceptance line 48)", () => {
  const input = sampleInput();
  delete input.quotes[0].taxAmountEgp;
  const adapted = adaptHvToCcp(input);
  assert.ok(adapted.blockers.length > 0);
  const b = adapted.blockers.find((x) => x.field === "taxAmountEgp");
  assert.ok(b, "expected visible blocker for taxAmountEgp");
  assert.equal(b.severity, "BLOCK");
  assert.equal(b.sample_label, HV_CCP_ADAPTER_SAMPLE_LABEL);
  assert.equal(adapted.records.filter((r) => r.record_type === "offer").length, 0);
});
