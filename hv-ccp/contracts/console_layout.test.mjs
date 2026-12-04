import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { projectCcpArtifact, hashProjectionPayload } from "./console_projection.ts";
import { renderConsoleHtml } from "./console_export.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");
const sample = JSON.parse(fs.readFileSync(path.join(ROOT, ".tmp/run-artifact.sample.json"), "utf8"));

function buildHtml() {
  const p = projectCcpArtifact(sample);
  assert.equal(p.ok, true, p.ok ? "" : p.error);
  const projectionSha256 = hashProjectionPayload(p.value);
  const record = {
    kind: "CCP_SUMMARY_SHOWN",
    solverRunId: "sample-run-snapshot-id-very-long-identifier-to-force-wrap-check",
    hotelId: "sample-hotel",
    shownTo: "sample-user",
    summaryShownAt: "2026-12-03T00:00:00.000Z",
    summarySha256: projectionSha256,
    payload: p.value,
  };
  return renderConsoleHtml(record, projectionSha256);
}

function runChrome(width) {
  const html = buildHtml();
  const tmp = path.join(ROOT, ".tmp/console-layout-check.html");
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  fs.writeFileSync(tmp, html, "utf8");
  const script = `
const fs = require('fs');
const { chromium } = require('playwright');
(async () => {
  const html = fs.readFileSync(process.argv[2], 'utf8');
  const width = Number(process.argv[3]);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width, height: 1600 } });
  await page.setContent(html, { waitUntil: 'load' });
  const result = await page.evaluate(() => {
    const de = document.documentElement;
    const body = document.body;
    const right = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { right: r.right, left: r.left, width: r.width };
    };
    const side = document.querySelector('.sc-hero-side');
    const hashCodes = [...document.querySelectorAll('.sc-hash code')].map((el) => right(el));
    return {
      scrollWidth: Math.max(de.scrollWidth, body.scrollWidth),
      clientWidth: de.clientWidth,
      innerWidth: window.innerWidth,
      sideRight: right(side)?.right ?? null,
      hashRights: hashCodes.map((r) => r?.right ?? null),
    };
  });
  await browser.close();
  process.stdout.write(JSON.stringify(result));
})().catch((e) => { console.error(e.stack || String(e)); process.exit(2); });
`;
  const r = spawnSync(process.execPath, ["-e", script, tmp, String(width)], {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
  });
  if (r.status !== 0) {
    throw new Error(`chrome check failed (${width}): ${r.status}\n${r.stdout}\n${r.stderr}`);
  }
  const line = r.stdout.trim().split(/\n/).filter(Boolean).pop();
  return JSON.parse(line);
}

for (const width of [390, 1280]) {
  test(`export has no horizontal overflow at ${width}px`, () => {
    const m = runChrome(width);
    assert.ok(m.scrollWidth <= m.clientWidth, `scrollWidth ${m.scrollWidth} > clientWidth ${m.clientWidth} @${width}`);
    assert.ok(m.sideRight <= m.clientWidth + 1, `status side right ${m.sideRight} outside ${m.clientWidth} @${width}`);
    for (const right of m.hashRights) {
      assert.ok(right <= m.clientWidth + 1, `hash right ${right} outside ${m.clientWidth} @${width}`);
    }
  });
}
