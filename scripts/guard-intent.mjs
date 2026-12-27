#!/usr/bin/env node
/**
 * Intent gate.
 *
 * The design gate stops structural drift. It cannot know why a module exists —
 * that the solver must be exact, that an audit must be exportable, that a
 * supplier is verified by tools. This gate holds those reasons.
 *
 * intent/model.json states each invariant: what the module is for, which file
 * implements it, and which test would fail if it stopped being true. This
 * script fails the build when:
 *
 *   - an invariant marked `enforced` has no evidence or no proof, or its
 *     evidence/test file no longer exists (the claim outlived the code);
 *   - an invariant marked `partial` or `missing` does not state its gap (the
 *     honest status was dropped to make the board look green);
 *   - the same invariant id appears twice.
 *
 * It cannot judge whether the reason is the *right* reason. Only the owner can.
 * It can guarantee that a reason is never silently lost.
 *
 * Usage: node scripts/guard-intent.mjs [--json]
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const asJson = process.argv.includes("--json");
const modelPath = join(root, "intent/model.json");

let model;
try {
  model = JSON.parse(readFileSync(modelPath, "utf8"));
} catch (error) {
  console.error(`intent gate: cannot read intent/model.json: ${error.message}`);
  process.exit(2);
}

const STATUSES = new Set(["enforced", "partial", "missing"]);
const problems = [];
const seen = new Set();
const counts = { enforced: 0, partial: 0, missing: 0 };

for (const invariant of model.invariants ?? []) {
  const id = invariant.id ?? "(no id)";

  if (seen.has(id)) problems.push({ id, detail: "duplicate invariant id" });
  seen.add(id);

  if (!STATUSES.has(invariant.status)) {
    problems.push({ id, detail: `unknown status "${invariant.status}" — use enforced, partial or missing` });
    continue;
  }
  counts[invariant.status] += 1;

  if (!invariant.reason || invariant.reason.length < 20) {
    problems.push({ id, detail: "no stated reason — an invariant without a reason is a rule nobody can argue with" });
  }

  if (invariant.status === "enforced") {
    const evidence = invariant.evidence ?? [];
    const proof = invariant.proof ?? [];
    if (evidence.length === 0) problems.push({ id, detail: "marked enforced but names no evidence file" });
    if (proof.length === 0) problems.push({ id, detail: "marked enforced but names no proof test" });
    for (const file of [...evidence, ...proof]) {
      if (!existsSync(join(root, file))) {
        problems.push({ id, detail: `claims ${file}, which does not exist` });
      }
    }
  } else if (!invariant.gap) {
    problems.push({ id, detail: `marked ${invariant.status} without stating the gap` });
  }
}

if (asJson) {
  console.log(JSON.stringify({ counts, problems }, null, 2));
} else {
  console.log(`intent gate: ${counts.enforced} enforced, ${counts.partial} partial, ${counts.missing} missing`);
  for (const problem of problems) {
    console.error(`\n  ✗ ${problem.id}\n      ${problem.detail}`);
  }
}

if (problems.length > 0) {
  console.error(`\nintent gate: FAIL — ${problems.length} problem(s).`);
  process.exit(1);
}

if (!asJson) console.log("intent gate: PASS");
