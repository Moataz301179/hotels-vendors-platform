#!/usr/bin/env node
/**
 * Domain gate — the sector audits the product, not the owner.
 *
 * The owner kept finding missing factors himself: FX, inflation, savings
 * baseline. Every other gate checks what someone already encoded; nothing
 * checked what hospitality procurement *requires*. This does.
 *
 * `domain/factors.json` lists the factors the sector cannot ignore, each with a
 * status:
 *   modelled — implemented, with evidence (and a proof test where one exists)
 *   partial  — implemented in part; evidence required, limitation stated
 *   absent   — known missing; the system prints it so nobody has to discover it
 *   excluded — deliberately out of scope, with the reason recorded
 *
 * The build fails when a factor marked `modelled` loses its evidence or proof,
 * when a status is invalid, or when an exclusion has no reason. Absent factors
 * are printed on every build so the gap stays visible.
 *
 * Usage: node scripts/guard-domain.mjs [--json] [--strict]
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const asJson = process.argv.includes("--json");
const strict = process.argv.includes("--strict");

let register;
try {
  register = JSON.parse(readFileSync(join(root, "domain/factors.json"), "utf8"));
} catch (error) {
  console.error(`domain gate: cannot read domain/factors.json: ${error.message}`);
  process.exit(2);
}

const STATUS = new Set(["modelled", "partial", "absent", "excluded"]);
const problems = [];
const counts = { modelled: 0, partial: 0, absent: 0, excluded: 0 };
const absent = [];
const seen = new Set();

for (const factor of register.factors ?? []) {
  const id = factor.id ?? "(no id)";
  if (seen.has(id)) problems.push({ id, detail: "duplicate factor id" });
  seen.add(id);

  if (!factor.question || factor.question.length < 20) {
    problems.push({ id, detail: "no stated question — a factor must ask something the sector would ask" });
  }
  if (!STATUS.has(factor.status)) {
    problems.push({ id, detail: `unknown status "${factor.status}"` });
    continue;
  }
  counts[factor.status] += 1;

  if (factor.status === "modelled") {
    const evidence = factor.evidence ?? [];
    if (evidence.length === 0) problems.push({ id, detail: "marked modelled but names no evidence" });
    for (const path of [...evidence, ...(factor.proof ?? [])]) {
      if (!existsSync(join(root, path))) problems.push({ id, detail: `claims ${path}, which does not exist` });
    }
  }

  if (factor.status === "partial") {
    for (const path of factor.evidence ?? []) {
      if (!existsSync(join(root, path))) problems.push({ id, detail: `claims ${path}, which does not exist` });
    }
    if (!factor.note) problems.push({ id, detail: "marked partial without stating the limitation" });
  }

  if (factor.status === "absent") {
    if (!factor.note) problems.push({ id, detail: "marked absent without saying what is missing" });
    absent.push({ id, question: factor.question });
  }

  if (factor.status === "excluded" && !factor.excludedReason) {
    problems.push({ id, detail: "excluded without a reason" });
  }
}

const total = Object.values(counts).reduce((sum, n) => sum + n, 0);

if (asJson) {
  console.log(JSON.stringify({ counts, total, absent, problems }, null, 2));
} else {
  console.log(
    `domain gate: ${total} sector factor(s) — ${counts.modelled} modelled, ${counts.partial} partial, ${counts.absent} absent, ${counts.excluded} excluded`,
  );
  if (absent.length > 0) {
    console.log("  absent (the system, not the owner, is naming these):");
    for (const item of absent) console.log(`    · ${item.id} — ${item.question}`);
  }
  for (const problem of problems) console.error(`\n  ✗ ${problem.id}\n      ${problem.detail}`);
}

const failed = problems.length > 0 || (strict && absent.length > 0);
if (failed) {
  console.error(`\ndomain gate: FAIL — ${problems.length} problem(s)${strict ? `, ${absent.length} absent (strict)` : ""}.`);
  process.exit(1);
}

if (!asJson) console.log("domain gate: PASS");
