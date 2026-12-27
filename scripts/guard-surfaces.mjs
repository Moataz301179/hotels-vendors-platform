#!/usr/bin/env node
/**
 * Design gate.
 *
 * Every operational surface used to invent its own table, its own header and
 * its own empty state, which is why the same class of defect was found by hand
 * on a different page every week. The palette guard already makes a stray
 * colour fail the build; this does the same for structure.
 *
 * Rules
 *  1. A raw <table> may only be rendered by a sanctioned shared primitive, or
 *     by a file listed in `migrating`.
 *  2. The legacy `workspace-page-header` may only appear in a listed file.
 *  3. The allowlist is a ratchet: if a listed file no longer violates a rule,
 *     the entry is stale and the build fails. It can only shrink.
 *
 * Usage: node scripts/guard-surfaces.mjs [--json] [--root <dir>]
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
};
const root = opt("root", process.cwd());
const asJson = args.includes("--json");

const allowlistPath = join(root, "design-gate.allowlist.json");
let allowlist;
try {
  allowlist = JSON.parse(readFileSync(allowlistPath, "utf8"));
} catch (error) {
  console.error(`design gate: cannot read ${relative(root, allowlistPath)}: ${error.message}`);
  process.exit(2);
}

const sanctioned = new Set(allowlist.sanctioned ?? []);
const migrating = new Set(allowlist.migrating ?? []);

/**
 * A record list must use OpsTable. A genuine data table — one with a caption
 * and row headers — is a different object (a computed breakdown, a comparison),
 * and forcing it into the record primitive would lose its semantics. Those are
 * recognised by carrying both `caption` and `scope="row"`.
 */
const isDataTable = (source) => /<caption/.test(source) && /scope="row"/.test(source);

const RULES = [
  { id: "raw-table", pattern: /<table[\s>]/, message: "renders its own <table> instead of OpsTable", unless: isDataTable },
  { id: "legacy-header", pattern: /workspace-page-header/, message: "builds its own page header instead of OpsHeader" },
];

function walk(directory) {
  const out = [];
  for (const entry of readdirSync(directory)) {
    if (entry === "node_modules" || entry === ".next") continue;
    const full = join(directory, entry);
    const stats = statSync(full);
    if (stats.isDirectory()) out.push(...walk(full));
    else if (entry.endsWith(".tsx")) out.push(full);
  }
  return out;
}

// Scope: operational surfaces only. Editorial marketing components legitimately
// own their layout and are governed by the palette guard instead.
const SCOPED_DIRS = ["components/ops", "components/ui", "components/shared", "components/dashboard", "components/dashboards", "components/procurement", "components/v2"];
const files = SCOPED_DIRS.flatMap((dir) => {
  try {
    return walk(join(root, dir));
  } catch {
    return [];
  }
});
const violations = [];
const stale = [];
const migrated = [];

for (const file of files) {
  const rel = relative(root, file).split("\\").join("/");
  if (sanctioned.has(rel)) continue;
  const source = readFileSync(file, "utf8");
  const hits = RULES.filter((rule) => rule.pattern.test(source) && !(rule.unless && rule.unless(source)));
  if (hits.length > 0) {
    if (migrating.has(rel)) continue;
    violations.push({ file: rel, rules: hits.map((rule) => rule.id), detail: hits.map((rule) => rule.message) });
  } else {
    if (migrating.has(rel)) stale.push(rel);
    if (source.includes("@/components/ops/primitives")) migrated.push(rel);
  }
}

const report = {
  migrated: migrated.length,
  migrating: migrating.size,
  sanctioned: sanctioned.size,
  violations,
  stale,
};

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`design gate: ${migrated.length} surface(s) on the shared primitives, ${migrating.size} still migrating, ${sanctioned.size} sanctioned primitive(s)`);
  for (const violation of violations) {
    console.error(`\n  ✗ ${violation.file}`);
    for (const detail of violation.detail) console.error(`      ${detail}`);
    console.error("      Use components/ops/primitives (OpsHeader, OpsToolbar, OpsTable, OpsEmpty, OpsMetric, Chip).");
  }
  for (const file of stale) {
    console.error(`\n  ! ${file} no longer violates a rule but is still listed in design-gate.allowlist.json — remove it.`);
  }
}

if (violations.length > 0 || stale.length > 0) {
  console.error(
    `\ndesign gate: FAIL — ${violations.length} new violation(s), ${stale.length} stale allowlist entr${stale.length === 1 ? "y" : "ies"}.`,
  );
  process.exit(1);
}

// Keep stdout machine-readable under --json.
if (!asJson) console.log("design gate: PASS");
