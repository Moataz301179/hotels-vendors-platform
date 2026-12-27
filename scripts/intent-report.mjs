#!/usr/bin/env node
/**
 * Live intent report.
 *
 * The gates prove the code still contains what it claims. This proves the
 * running deployment still behaves as the claims require — an assurance board
 * rather than a colour on a workflow.
 *
 * It reads `intent/model.json`, probes each invariant's `live` checks against a
 * base URL, and prints one row per invariant: enforced / degraded / open. It is
 * read-only and never fails a build; run it when you want to know the truth.
 *
 * Reading the results honestly: an API path answered with 401 proves it is
 * protected, NOT that the route exists — the proxy refuses any /api/ path
 * before routing. Page probes (307 for a guarded page) and public artifacts
 * (200 on a published proof file) are the signals that prove existence.
 *
 * Usage:
 *   node scripts/intent-report.mjs [--base https://www.hotelsvendors.com]
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
};

const root = process.cwd();
const base = opt("base", "https://www.hotelsvendors.com");
const model = JSON.parse(readFileSync(join(root, "intent/model.json"), "utf8"));

async function probe(check) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(new URL(check.url, base), {
      method: check.method ?? "GET",
      signal: controller.signal,
      redirect: "manual",
      headers: { "user-agent": "HOTELSVENDORS intent report" },
    });
    const expected = check.expect ?? [200];
    return { url: check.url, status: response.status, ok: expected.includes(response.status), expected };
  } catch (error) {
    return { url: check.url, status: null, ok: false, expected: check.expect ?? [200], error: error.message };
  } finally {
    clearTimeout(timer);
  }
}

const rows = [];
for (const invariant of model.invariants) {
  const checks = invariant.live ?? [];
  if (checks.length === 0) {
    rows.push({ invariant, state: invariant.status === "enforced" ? "enforced (no live check)" : invariant.status, details: [] });
    continue;
  }
  const results = [];
  for (const check of checks) results.push(await probe(check));
  const failed = results.filter((result) => !result.ok);
  rows.push({
    invariant,
    state: failed.length === 0 ? "live" : "degraded",
    details: results,
  });
}

const pad = (text, width) => String(text).padEnd(width).slice(0, width);
console.log(`\nintent report · ${base}\n`);
for (const row of rows) {
  console.log(`${pad(row.invariant.id, 30)} ${pad(row.state, 24)} ${row.invariant.module}`);
  for (const detail of row.details) {
    const mark = detail.ok ? "✓" : "✗";
    console.log(`  ${mark} ${pad(detail.url, 38)} ${detail.status ?? "no response"}${detail.ok ? "" : ` (expected ${detail.expected.join("/")})`}`);
  }
  if (row.state === "degraded") console.log(`    ! ${row.invariant.reason}`);
}

const degraded = rows.filter((row) => row.state === "degraded").length;
const open = rows.filter((row) => row.invariant.status !== "enforced").length;
console.log(`\n${rows.length} invariant(s) · ${degraded} degraded · ${open} still open by design\n`);
