#!/usr/bin/env node
/**
 * Soundness score and the ranked backlog that follows from it.
 *
 * The loop the owner describes: an input is never linked, so the promise it
 * feeds is never true, so it gets buried, and the next version buries it again.
 * Checking more items does not end that — a rule does.
 *
 * The rule: while a declared outcome is unsound, nothing new is opened. Work is
 * ranked by how many outcomes a fix unlocks, so the backlog is derived from the
 * promises rather than from opinions.
 *
 * Usage: node scripts/soundness.mjs [--json]
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const asJson = process.argv.includes("--json");
const register = JSON.parse(readFileSync(join(root, "domain/factors.json"), "utf8"));

const byId = new Map((register.factors ?? []).map((factor) => [factor.id, factor]));
const outcomes = register.outcomes ?? [];

const scored = outcomes.map((outcome) => {
  const deps = (outcome.dependsOn ?? []).map((id) => byId.get(id)).filter(Boolean);
  const missing = deps.filter((factor) => factor.status === "absent").map((factor) => factor.id);
  const partial = deps.filter((factor) => factor.status === "partial").map((factor) => factor.id);
  const state = missing.length > 0 ? "unsound" : partial.length > 0 ? "at-risk" : "sound";
  return { id: outcome.id, statement: outcome.statement, state, missing, partial };
});

const sound = scored.filter((item) => item.state === "sound").length;

// Which blocking factor unlocks the most promises, and which would lift an
// at-risk promise to sound.
const unlocks = new Map();
for (const outcome of scored) {
  const blocking = outcome.state === "unsound" ? outcome.missing : outcome.state === "at-risk" ? outcome.partial : [];
  for (const factor of blocking) {
    if (!unlocks.has(factor)) unlocks.set(factor, { factor, outcomes: [], completes: 0 });
    const entry = unlocks.get(factor);
    entry.outcomes.push(outcome.id);
    const remaining = outcome.state === "unsound"
      ? outcome.missing.filter((id) => id !== factor).length
      : 0;
    if (remaining === 0) entry.completes += 1;
  }
}

const ranked = [...unlocks.values()]
  .sort((a, b) => b.completes - a.completes || b.outcomes.length - a.outcomes.length)
  .map((entry) => ({
    factor: entry.factor,
    question: byId.get(entry.factor)?.question ?? "",
    unblocks: entry.outcomes.length,
    completes: entry.completes,
    outcomes: entry.outcomes,
  }));

const report = { score: `${sound}/${scored.length}`, sound, total: scored.length, outcomes: scored, ranked };

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
}

console.log(`\nsoundness: ${report.score} declared promises hold\n`);
for (const outcome of scored) {
  const mark = outcome.state === "sound" ? "✓" : outcome.state === "at-risk" ? "!" : "✗";
  console.log(`  ${mark} ${outcome.id.padEnd(22)} ${outcome.state}`);
}
console.log("\nranked by promises unlocked — this is the backlog:\n");
for (const item of ranked.slice(0, 8)) {
  const impact = item.completes > 0
    ? `completes ${item.completes} promise(s)`
    : `advances ${item.unblocks} promise(s)`;
  console.log(`  ${item.factor.padEnd(26)} ${impact}`);
  console.log(`      ${item.question}`);
}
console.log("\nrule: no new surface, feature or copy change while a promise is unsound.");
console.log("work the top of this list until the score moves; then re-run and read it again.\n");
