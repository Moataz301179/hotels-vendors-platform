#!/usr/bin/env node
/**
 * Removes retail consumer packs from a catalogue JSON file at the source.
 *
 * Works on both shapes the pipeline uses:
 *   - a staging file: a bare array of rows (cat3k.json, cat3k_v2.json)
 *   - the generated catalogue: { version, count, items } (data/catalog-3k.json)
 *
 * Idempotent: a second run reports no change. Writes a timestamped .bak next to
 * the file before touching it and prints a JSON report of every row removed or
 * re-filed.
 *
 * Run: node scripts/catalog/prune-retail-packs.mjs <file> [file...]
 */
import fs from 'node:fs';
import { applyCatalogueRules } from './retail-pack-rule.mjs';

function detectIndent(text) {
  const match = /\n( +)"/.exec(text);
  return match ? match[1].length : 1;
}

function prune(path) {
  const raw = fs.readFileSync(path, 'utf8');
  const parsed = JSON.parse(raw);
  const isCatalogue = !Array.isArray(parsed) && Array.isArray(parsed.items);
  const rows = isCatalogue ? parsed.items : parsed;
  if (!Array.isArray(rows)) throw new Error(`${path}: no row array found`);

  const { rows: kept, rejected, refiled } = applyCatalogueRules(rows);
  const report = { file: path, shape: isCatalogue ? 'catalogue' : 'staging', before: rows.length, after: kept.length, rejected, refiled };
  if (!rejected.length && !refiled.length) {
    console.log(JSON.stringify({ ...report, changed: false }, null, 1));
    return report;
  }

  const backup = `${path}.bak-${new Date().toISOString().replace(/[-:T]/g, '').slice(0, 15)}`;
  fs.copyFileSync(path, backup);
  const indent = detectIndent(raw);
  const next = isCatalogue
    ? { ...parsed, version: parsed.version ?? 2, count: kept.length, items: kept }
    : kept;
  const text = JSON.stringify(next, null, indent) + (raw.endsWith('\n') ? '\n' : '');
  fs.writeFileSync(path, text);
  console.log(JSON.stringify({ ...report, changed: true, backup }, null, 1));
  return report;
}

const files = process.argv.slice(2);
if (!files.length) {
  console.error('Usage: node scripts/catalog/prune-retail-packs.mjs <file> [file...]');
  process.exit(2);
}
let removed = 0;
for (const file of files) removed += prune(file).rejected.length;
console.log(`removed ${removed} retail pack row(s)`);
