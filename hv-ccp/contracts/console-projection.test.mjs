import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  projectCcpArtifact,
  hashProjectionPayload,
  canonicalProjectionJson,
  recordConsoleProjection,
  readConsoleProjection,
  projectionDisplayStatus,
} from "./console_projection.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");
const sample = JSON.parse(readFileSync(path.join(ROOT, ".tmp/run-artifact.sample.json"), "utf8"));

test("projects owner-approved fields from real sample artifact and is buyer-safe", () => {
  const p = projectCcpArtifact(sample);
  assert.equal(p.ok, true, p.ok ? "" : p.error);
  const v = p.value;
  assert.equal(v.objective_egp, "2876509.21");
  assert.equal(v.objective_p, 287650921);
  assert.equal(v.status, "FEASIBLE_CERTIFIED");
  assert.equal(v.certificate.verdict, "PASS");
  assert.equal(v.certificate.gap, "0.008624");
  assert.equal(v.certificate.bound_p, 285170283);
  assert.equal(v.certificate.violation_count, 0);
  assert.equal(v.certificate.objective_match, true);
  assert.match(v.artifactHash, /^[a-f0-9]{64}$/);
  assert.ok(v.artifactHashShort.length <= 13);

  // Candidate gap
  assert.equal(v.candidateGap.label, "best alternative strategy the engine ran");
  assert.equal(v.candidateGap.chosenObjectiveP, 287650921);
  assert.equal(v.candidateGap.bestAlternative?.candidate, "optimistic");
  assert.equal(v.candidateGap.deltaP, 1113300); // 288764221 - 287650921

  // Families
  const budget = v.families.find((f) => f.name === "budget");
  assert.deepEqual(budget, { name: "budget", min_slack: 364760, checked: 200, violations: 0 });
  assert.ok(v.tightFamilies.some((f) => f.min_slack === 0));
  assert.ok(v.headroomFamilies.some((f) => f.name === "budget"));
  assert.ok(!v.tightFamilies.some((f) => f.name === "budget"));

  // Refusals - engine's own report only
  assert.equal(v.refusals.label, "engine's own report");
  assert.deepEqual(v.refusals.notes, [{ code: "HV_NO_NATIVE_CREDIT", funder_id: "FND-1" }]);
  assert.equal(v.refusals.explanation, null);

  // Runtime pin + fixture
  assert.deepEqual(v.runtimePin, { python: "3.10.12", highspy: "1.16.0", threads: 1, random_seed: 0, exact_subproblem_gap: "0" });
  assert.deepEqual(v.fixture, { hotels: 100, skus: 6, periods: 4, seed: 8 });

  // Buyer-safe: no raw unit economics, supplier identities, internal method names as exposure
  const text = canonicalProjectionJson(v);
  assert.doesNotMatch(text, /supplier_ref|supplier_key|hotel_unit_price_p|line_total_p|unit_price_egp|OF-\d+|SUP-[a-f0-9]/);
  assert.doesNotMatch(text, /_lagrangian|_solve_master|downgraded_tiers|reliability/i);
});

test("recorded projection hash equals recomputed hash from rendered payload", async () => {
  const calls = [];
  const client = { auditLog: { async create(args) { calls.push(args); return { id: "p1", ...args.data }; } , async findFirst(){ return null; } } };
  const res = await recordConsoleProjection({
    tenantId: "t1", actorId: "u1", hotelId: "h1", solverRunId: "r1", rawResult: sample, profile: "hv_plan_v2",
    now: () => new Date("2026-12-03T00:00:00.000Z"), client,
  });
  assert.equal(res.ok, true, res.ok ? "" : res.error);
  const rec = res.value.record;
  const recomputed = hashProjectionPayload(rec.payload);
  assert.equal(rec.summarySha256, recomputed);
  const parsed = readConsoleProjection(rec);
  assert.equal(parsed.ok, true, parsed.ok ? "" : parsed.error);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].data.changes.kind, "CCP_SUMMARY_SHOWN");
});

test("tampered projection payload is rejected (hash mismatch)", () => {
  const projected = projectCcpArtifact(sample);
  assert.equal(projected.ok, true);
  const record = {
    kind: "CCP_SUMMARY_SHOWN", solverRunId: "r1", hotelId: "h1", shownTo: "u1",
    summaryShownAt: "2026-12-03T00:00:00.000Z", summarySha256: hashProjectionPayload(projected.value),
    payload: { ...projected.value, objective_egp: "1.00" },
  };
  const read = readConsoleProjection(record);
  assert.equal(read.ok, false);
  assert.equal(read.error, "CCP_PROJECTION_HASH_MISMATCH");
});

test("missing result is explicit error, never blank/zero", () => {
  const p = projectCcpArtifact(null);
  assert.equal(p.ok, false);
  const p2 = projectCcpArtifact({ artifact: { status: "OPTIMAL" } });
  assert.equal(p2.ok, false);
  assert.equal(projectionDisplayStatus(null, "CCP_PROJECTION_MISSING"), "error");
});

test("blocked/cert-not-pass projects to blocked display state", () => {
  const projected = projectCcpArtifact(sample);
  assert.equal(projected.ok, true);
  const rec = {
    kind: "CCP_SUMMARY_SHOWN", solverRunId: "r1", hotelId: "h1", shownTo: "u1",
    summaryShownAt: "2026-12-03T00:00:00.000Z", summarySha256: "",
    payload: { ...projected.value, certificate: { ...projected.value.certificate, verdict: "FAIL" } },
  };
  rec.summarySha256 = hashProjectionPayload(rec.payload);
  assert.equal(projectionDisplayStatus(rec), "blocked");
});
