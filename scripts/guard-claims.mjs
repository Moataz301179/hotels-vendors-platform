#!/usr/bin/env node
/**
 * Commercial-claims gate — the four owner decisions, enforced in code.
 *
 * 1. Charging is authorized: fee-math reports chargeable: true.
 * 2. Supplier-paid 2.0% stepping to 1.75% / 1.5%; hotel fee 0; no guarantee reserve.
 * 3. No surface promises a 48-hour payout as an HV commitment. A 48h figure is
 *    only allowed when explicitly tied to a licensed funder's published target.
 * 4. Withdrawn, unsourced market premises cannot re-enter customer-facing copy.
 *
 * Usage: node scripts/guard-claims.mjs [--json]
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const asJson = process.argv.includes("--json");
const failures = [];

function read(rel) {
  return readFileSync(join(root, rel), "utf8");
}

function walk(dir) {
  const out = [];
  try {
    for (const entry of readdirSync(join(root, dir))) {
      if (entry === "node_modules") continue;
      const rel = join(dir, entry);
      if (statSync(join(root, rel)).isDirectory()) out.push(...walk(rel));
      else if (rel.endsWith(".tsx")) out.push(rel);
    }
  } catch {
    // directory absent
  }
  return out;
}

// 1–2. Fee policy invariants.
const feeMath = read("lib/fintech/fee-math.ts");
const feeCalculator = read("lib/fintech/fee-calculator.ts");
const orderFee = read("lib/procurement/order-fee.ts");

const feeChecks = [
  [feeMath, "chargeable: true", "fee-math must report the fee as chargeable"],
  [feeMath, "BASE: 200", "base supplier fee must be 2.0%"],
  [feeMath, "ABOVE_500K: 175", "500k tier must be 1.75%"],
  [feeMath, "ABOVE_1_5M: 150", "1.5M tier must be 1.5%"],
  [feeMath, "hotelFeeBps: 0", "hotel fee must be 0"],
  [feeMath, "guaranteeReserveBps: 0", "no guarantee reserve may be charged"],
  [feeCalculator, "authorizationEvidence !== OWNER_AUTHORIZATION_REFERENCE", "fee write must require recorded owner authorization"],
  [orderFee, "supplierFeeBps() / 100", "order fee must use the authorized rate"],
];
for (const [source, needle, reason] of feeChecks) {
  if (!source.includes(needle)) failures.push({ gate: "fee-policy", file: "lib/fintech/", reason });
}

// 3–4. Customer-facing copy.
const WITHDRAWN = [
  /\b51\.2%\b/,
  /\b21\.54B\b/,
  /\b\$?780K\b/,
  /60% of hotel storage/,
  /1,853 factories/,
  /1\.5[–-]2\.5%\s+Platform Fees/i,
];
const PAYOUT_WORD = /\b(payout|cash-out|cash out|settlement|factoring|settle in|paid in)\b|تسوية|صرف/i;
const FUNDER_QUALIFIER = /\b(funder|licensed|underwriting)\b|الممول|مرخّص/i;
const HOURS_48 = /\b48\s*h(?:our)?s?\b|48\s*ساعة/i;

for (const file of [...walk("app"), ...walk("components")]) {
  const lines = read(file).split("\n");
  lines.forEach((line, index) => {
    for (const re of WITHDRAWN) {
      if (re.test(line)) failures.push({ gate: "withdrawn-premise", file, line: index + 1, text: line.trim().slice(0, 140) });
    }
    if (HOURS_48.test(line) && PAYOUT_WORD.test(line) && !FUNDER_QUALIFIER.test(line)) {
      failures.push({ gate: "unqualified-48h", file, line: index + 1, text: line.trim().slice(0, 140) });
    }
  });
}

if (asJson) {
  console.log(JSON.stringify({ failures, passed: failures.length === 0 }, null, 2));
} else if (failures.length === 0) {
  console.log("claims gate: PASS — 2.0% supplier fee, 0% hotel, no reserve, no unqualified 48h, no withdrawn premises");
} else {
  console.error(`claims gate: FAIL — ${failures.length} violation(s)`);
  for (const failure of failures) {
    console.error(`  ✗ [${failure.gate}] ${failure.file}${failure.line ? `:${failure.line}` : ""} — ${failure.reason ?? failure.text}`);
  }
}

process.exit(failures.length === 0 ? 0 : 1);
