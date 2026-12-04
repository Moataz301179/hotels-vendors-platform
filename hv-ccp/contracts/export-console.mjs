#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const ARTIFACT_PATH = path.join(ROOT, ".tmp/run-artifact.sample.json");
const OUT_PATH = path.join(ROOT, ".tmp/console-export/index.html");

const { projectCcpArtifact, hashProjectionPayload } = await import("./console_projection.ts");
const { renderConsoleHtml, extractProjectionPayloadFromHtml } = await import("./console_export.ts");

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

function loadArtifact() {
  const raw = JSON.parse(fs.readFileSync(ARTIFACT_PATH, "utf8"));
  const projected = projectCcpArtifact(raw);
  if (!projected.ok) fail(`projection failed: ${projected.error}`);
  const payload = projected.value;
  const projectionSha256 = hashProjectionPayload(payload);
  const record = {
    kind: "CCP_SUMMARY_SHOWN",
    solverRunId: "sample-run",
    hotelId: "sample-hotel",
    shownTo: "sample-user",
    summaryShownAt: "2026-12-03T00:00:00.000Z",
    summarySha256: projectionSha256,
    profile: "hv_plan_v2",
    payload,
  };
  return { record, projectionSha256 };
}

function exportHtml() {
  const { record, projectionSha256 } = loadArtifact();
  const html = renderConsoleHtml(record, projectionSha256);
  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, html, "utf8");
  console.log(`wrote ${OUT_PATH}`);
  console.log(`artifactHash ${record.payload.artifactHash}`);
  console.log(`projectionSha256 ${projectionSha256}`);
}

function verifyHtml() {
  if (!fs.existsSync(OUT_PATH)) fail(`missing ${OUT_PATH}`);
  const html = fs.readFileSync(OUT_PATH, "utf8");
  const { payload, sha256 } = extractProjectionPayloadFromHtml(html);
  if (!payload || !sha256) fail("embedded projection payload missing");
  const recomputed = hashProjectionPayload(payload);
  if (recomputed !== sha256) fail(`hash mismatch: embedded=${sha256} recomputed=${recomputed}`);
  const attr = html.match(/data-projection-sha256="([a-f0-9]{64})"/i);
  if (!attr || attr[1].toLowerCase() !== sha256) fail("data-projection-sha256 mismatch");
  if (!html.includes(`Projection sha256</span>`) || !html.includes(`title="${sha256}">${sha256}</code>`)) fail("projection sha256 not displayed beside artifact hash");
  console.log(`verify ok ${sha256}`);
}

const verify = process.argv.includes("--verify");
if (verify) verifyHtml();
else exportHtml();
