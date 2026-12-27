#!/usr/bin/env node
/**
 * Copy gate — present what the customer wants, not what we can do.
 *
 * Owner instruction, repeated across many sessions and many agents: "we need to
 * present what the customer wants not what we can do". Every rewrite drifted
 * back to capability language, because nothing stopped it. This does.
 *
 * It flags customer-facing strings that describe US rather than the reader's
 * outcome:
 *   - "we provide / we offer / we deliver ..."          (the company as subject)
 *   - "our platform / our solution / our network ..."   (the product as subject)
 *   - solution-ese: seamless, robust, empower, leverage, ecosystem, cutting-edge
 *   - internal vocabulary on a customer page: governance, authority matrix,
 *     sealed commercial record, anonymized, provenance
 *
 * The baseline is a ratchet, like the design gate: the current counts are
 * recorded, a file may never exceed its baseline, and the baseline only shrinks.
 *
 * Usage: node scripts/guard-copy.mjs [--write-baseline] [--json]
 */
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const asJson = process.argv.includes("--json");
const writeBaseline = process.argv.includes("--write-baseline");
const baselinePath = join(root, "copy-gate.baseline.json");

const PATTERNS = [
  { id: "we-as-subject", re: /\bwe (provide|offer|deliver|enable|empower|help|built|created)\b/i },
  { id: "our-as-subject", re: /\bour (platform|solution|system|network|technology|ecosystem|mission)\b/i },
  { id: "solution-ese", re: /\b(seamless|robust|empower|leverage|ecosystem|cutting-edge|state-of-the-art|best-in-class|world-class)\b/i },
  { id: "internal-vocabulary", re: /\b(governance|authority matrix|sealed commercial record|anonymized|provenance|tenant|RBAC)\b/i },
];

const SCOPED = ["components/marketing", "app/(marketing)"];

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules") continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (full.endsWith(".tsx")) out.push(full);
  }
  return out;
}

const files = SCOPED.flatMap((dir) => {
  try {
    return walk(join(root, dir));
  } catch {
    return [];
  }
});

const findings = {};
for (const file of files) {
  const rel = file.slice(root.length + 1);
  const source = readFileSync(file, "utf8");
  // Only strings a visitor can read: double-quoted literals with a body.
  const strings = [...source.matchAll(/"([^"\\\n]{12,240})"/g)].map((match) => match[1]);
  const hits = [];
  for (const text of strings) {
    for (const pattern of PATTERNS) {
      if (pattern.re.test(text)) hits.push({ id: pattern.id, text: text.slice(0, 120) });
    }
  }
  if (hits.length > 0) findings[rel] = hits;
}

const counts = Object.fromEntries(Object.entries(findings).map(([file, hits]) => [file, hits.length]));
const total = Object.values(counts).reduce((sum, n) => sum + n, 0);

if (writeBaseline) {
  writeFileSync(baselinePath, JSON.stringify({ $comment: "Copy gate baseline — may only shrink. Regenerate with --write-baseline only after a deliberate cleanup.", counts }, null, 2) + "\n");
  console.log(`copy gate: baseline written with ${total} finding(s) across ${Object.keys(counts).length} file(s)`);
  process.exit(0);
}

const baseline = existsSync(baselinePath) ? JSON.parse(readFileSync(baselinePath, "utf8")).counts ?? {} : {};
const regressions = [];
for (const [file, count] of Object.entries(counts)) {
  const allowed = baseline[file] ?? 0;
  if (count > allowed) regressions.push({ file, count, allowed, examples: findings[file].slice(0, 2) });
}

if (asJson) {
  console.log(JSON.stringify({ total, files: Object.keys(counts).length, regressions }, null, 2));
} else {
  console.log(`copy gate: ${total} capability-phrase finding(s) in ${Object.keys(counts).length} file(s); baseline allows ${Object.values(baseline).reduce((s, n) => s + n, 0)}`);
  for (const regression of regressions) {
    console.error(`\n  ✗ ${regression.file} — ${regression.count} finding(s), baseline allowed ${regression.allowed}`);
    for (const example of regression.examples) console.error(`      [${example.id}] "${example.text}"`);
  }
}

if (regressions.length > 0) {
  console.error(`\ncopy gate: FAIL — ${regressions.length} file(s) now talk about us more than before.`);
  console.error("Rewrite as the reader's outcome: the subject is the result, not the company.");
  process.exit(1);
}

if (!asJson) console.log("copy gate: PASS");
