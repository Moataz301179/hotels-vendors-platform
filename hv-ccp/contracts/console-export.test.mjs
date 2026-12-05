import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { projectCcpArtifact, hashProjectionPayload } from "./console_projection.ts";
import { renderConsoleHtml, extractProjectionPayloadFromHtml, fmtGap, fmtStatus, fmtFamilyName } from "./console_export.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");
const sample = JSON.parse(fs.readFileSync(path.join(ROOT, ".tmp/run-artifact.sample.json"), "utf8"));

test("export renders from projection only and includes projection hash", () => {
  const p = projectCcpArtifact(sample);
  assert.equal(p.ok, true, p.ok ? "" : p.error);
  const projectionSha256 = hashProjectionPayload(p.value);
  const record = {
    kind: "CCP_SUMMARY_SHOWN",
    solverRunId: "r1",
    hotelId: "h1",
    shownTo: "u1",
    summaryShownAt: "2026-12-03T00:00:00.000Z",
    summarySha256: projectionSha256,
    payload: p.value,
  };
  const html = renderConsoleHtml(record, projectionSha256);
  assert.match(html, /Projection sha256/);
  assert.match(html, new RegExp(projectionSha256));
  assert.match(html, new RegExp(p.value.artifactHash));
  assert.match(html, /0\.8624%/);
  assert.match(html, /Certified, feasible/);
  assert.match(html, /drops consistent/);
  assert.doesNotMatch(html, /drops_consistent/);
  assert.match(html, /Engine code/);
  assert.match(html, /HV_NO_NATIVE_CREDIT/);
  assert.match(html, /2,876,509\.21 EGP/);
  assert.match(html, /2,851,702\.83 EGP/);
  assert.match(html, /2,887,642\.21 EGP/);
  assert.match(html, /11,133\.00 EGP/);
  assert.match(html, /Recorded capture/);
  assert.match(html, /This is a recorded capture of a completed run for input snapshot/);
  assert.match(html, /This page cannot run anything/);
  assert.match(html, /Use this ID to look the run up in the audit log\./);
  assert.doesNotMatch(html, /<button[^>]*sc-run/);
  assert.doesNotMatch(html, /<input[^>]*sc-input/);
  assert.match(html, /min slack 364,760 engine units/);
  assert.match(html, /min slack 162 engine units/);
  const { payload, sha256 } = extractProjectionPayloadFromHtml(html);
  assert.equal(sha256, projectionSha256);
  assert.equal(hashProjectionPayload(payload), projectionSha256);
});

test("export verify mode exits 0 on good file and non-zero on tamper", () => {
  const script = path.join(ROOT, "hv-ccp/contracts/export-console.mjs");
  const good = spawnSync(process.execPath, ["--experimental-strip-types", script], { cwd: ROOT, encoding: "utf8" });
  assert.equal(good.status, 0, good.stderr + good.stdout);
  const verify = spawnSync(process.execPath, ["--experimental-strip-types", script, "--verify"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(verify.status, 0, verify.stderr + verify.stdout);
  const out = path.join(ROOT, ".tmp/console-export/index.html");
  const html = fs.readFileSync(out, "utf8");
  const m = html.match(/(<script id="projection-payload"[^>]*>)([A-Za-z0-9+/=]+)(<\/script>)/);
  assert.ok(m);
  const b = Buffer.from(m[2], "base64");
  b[10] = b[10] ^ 1;
  fs.writeFileSync(out, html.replace(m[0], m[1] + b.toString("base64") + m[3]));
  const bad = spawnSync(process.execPath, ["--experimental-strip-types", script, "--verify"], { cwd: ROOT, encoding: "utf8" });
  assert.notEqual(bad.status, 0);
  // restore
  const restore = spawnSync(process.execPath, ["--experimental-strip-types", script], { cwd: ROOT, encoding: "utf8" });
  assert.equal(restore.status, 0, restore.stderr + restore.stdout);
});

test("format helpers are render-only and closed status map", () => {
  assert.equal(fmtGap("0.008624"), "0.8624%");
  assert.equal(fmtStatus("FEASIBLE_CERTIFIED"), "Certified, feasible");
  assert.equal(fmtStatus("UNKNOWN_ENUM"), "UNKNOWN_ENUM");
  assert.equal(fmtFamilyName("drops_consistent"), "drops consistent");
});
