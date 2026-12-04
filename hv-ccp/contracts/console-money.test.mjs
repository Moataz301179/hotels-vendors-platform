import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { formatConsoleAmount } from "./console_money.ts";
import { projectCcpArtifact } from "./console_projection.ts";
import { renderConsoleHtml, extractProjectionPayloadFromHtml } from "./console_export.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");
const sample = JSON.parse(fs.readFileSync(path.join(ROOT, ".tmp/run-artifact.sample.json"), "utf8"));

test("formats console money as literal EGP strings from artifact values", () => {
  const p = projectCcpArtifact(sample);
  assert.equal(p.ok, true, p.ok ? "" : p.error);
  const v = p.value;

  assert.equal(formatConsoleAmount(v.objective_p, "piastres"), "2,876,509.21 EGP");
  assert.equal(formatConsoleAmount(v.certificate.bound_p, "piastres"), "2,851,702.83 EGP");
  assert.equal(formatConsoleAmount(v.candidateGap.bestAlternative?.objective_p, "piastres"), "2,887,642.21 EGP");
  assert.equal(formatConsoleAmount(v.candidateGap.deltaP, "piastres"), "11,133.00 EGP");
});

test("export renders literal money strings from raw artifact values", () => {
  const p = projectCcpArtifact(sample);
  assert.equal(p.ok, true);
  const projectionSha256 = "0".repeat(64);
  const record = {
    kind: "CCP_SUMMARY_SHOWN",
    solverRunId: "sample-run",
    hotelId: "sample-hotel",
    shownTo: "sample-user",
    summaryShownAt: "2026-12-03T00:00:00.000Z",
    summarySha256: projectionSha256,
    payload: p.value,
  };
  const html = renderConsoleHtml(record, projectionSha256);
  assert.match(html, /2,876,509\.21 EGP/);
  assert.match(html, /2,851,702\.83 EGP/);
  assert.match(html, /2,887,642\.21 EGP/);
  assert.match(html, /11,133\.00 EGP/);
  assert.doesNotMatch(html, /285,170,283 EGP/);
  assert.doesNotMatch(html, /288,764,221 EGP/);

  const { payload } = extractProjectionPayloadFromHtml(html);
  assert.equal(payload.objective_p, 287650921);
  assert.equal(payload.certificate.bound_p, 285170283);
  assert.equal(payload.candidateGap.bestAlternative.objective_p, 288764221);
  assert.equal(payload.candidateGap.deltaP, 1113300);
});
