#!/usr/bin/env node
/**
 * Imports a sourcing pool into the catalogue, entirely on the server.
 * The pool is a file in the repo (data/sourcing/pool.json by default) or a path
 * given in HV_CATALOGUE_POOL. Any path under /Users/ is refused: the build must
 * never depend on the Mac again.
 *
 * Gates, in order: blocklist, retail rules, tree mapping, then the validator.
 * Writes the catalogue and an import report with staged, passed, skipped,
 * blocked, rejected and reviewed counts, each failure with its reason.
 *
 * Run: node scripts/catalog/build-from-pool.mjs [--dry] [--report path]
 */
import fs from 'node:fs';
import path from 'node:path';
import { applyCatalogueRules } from './retail-pack-rule.mjs';
import { mapRow } from './tree-map.mjs';

const LEAF_MAP = (() => {
  try { return JSON.parse(fs.readFileSync(new URL('./pool-leaf-map.json', import.meta.url), 'utf8')).map ?? {}; } catch { return {}; }
})();
const leafOf = (row) => LEAF_MAP[`${row.group}|${row.subcategory}`] ?? row.subcategory;

// Images are committed webp files; a row without one is not imported, because a
// catalogue card must never be empty.
const IMAGE_MAP = (() => {
  try { return JSON.parse(fs.readFileSync('data/sourcing/pool-image-map.json', 'utf8')).map ?? {}; } catch { return {}; }
})();
// Keyed by image URL first (several products can share one brochure page URL
// while carrying different pack shots), then by product URL for older pools.
const imageOf = (row) => IMAGE_MAP[row.image_url] ?? IMAGE_MAP[row.product_url] ?? null;

const DEFAULT_POOL = 'data/sourcing/pool.json';
const DRY = process.argv.includes('--dry');
const CATALOGUE = 'data/catalog-3k.json';

export function resolvePoolPath(env = process.env) {
  const raw = env.HV_CATALOGUE_POOL || DEFAULT_POOL;
  const abs = path.resolve(raw);
  if (/^\/Users\//.test(abs) || abs.includes('/Users/')) {
    throw new Error(`refusing pool path under /Users/ (${abs}): the import runs on the server only`);
  }
  return abs;
}

function readPool(file) {
  const text = fs.readFileSync(file, 'utf8');
  if (text.trim().startsWith('[') || text.trim().startsWith('{')) {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed;
    for (const key of ['rows', 'items', 'pool', 'records']) if (Array.isArray(parsed[key])) return parsed[key];
    throw new Error('pool JSON has no rows array');
  }
  return text.split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
}

const blocked = new Set(
  JSON.parse(fs.readFileSync(new URL('./blocked-catalog-ids.json', import.meta.url), 'utf8')).ids ?? [],
);

function main() {
  let poolPath;
  try { poolPath = resolvePoolPath(); }
  catch (err) { console.error(`POOL_PATH_REFUSED ${err.message}`); process.exit(64); }
  if (!fs.existsSync(poolPath)) {
    console.error(`POOL_MISSING ${poolPath}`);
    process.exit(66);
  }
  const poolAll = readPool(poolPath);
  const holds = poolAll.filter((r) => r.status && r.status !== 'gated_clean');
  const pool = poolAll.filter((r) => !r.status || r.status === 'gated_clean');
  const catalogue = JSON.parse(fs.readFileSync(CATALOGUE, 'utf8'));
  const items = catalogue.items ?? [];
  const seenUrls = new Set(items.map((i) => i.source).filter(Boolean));
  const seenKeys = new Set(items.map((i) => `${(i.supplier ?? '').toLowerCase()}|${(i.name ?? '').toLowerCase()}`));
  let nextId = Math.max(...items.map((i) => Number(String(i.catalogId ?? '').replace(/\D/g, '')) || 0)) + 1;
  let nextRank = Math.max(...items.map((i) => Number(i.rank) || 0)) + 1;

  const report = { pool: poolPath, staged: poolAll.length, holds: holds.map((r) => ({ supplier: r.supplier, name: r.name, status: r.status, reason: r.hold_reason })), passed: 0, skipped: [], blocked: [], rejected: [], reviewed: [], refiled: 0, imported: [] };

  const normalised = pool.map((row) => {
    const catalogId = row.catalogId ?? 'hv-c3k-' + String(nextId++).padStart(4, '0');
    return { ...row, catalogId };
  });

  const byId = new Map(normalised.map((r) => [r.catalogId, r]));
  for (const id of blocked) {
    if (byId.has(id)) { report.blocked.push({ catalogId: id, reason: 'on the violation audit blocklist' }); byId.delete(id); }
  }

  // The tree mapping runs before the rules: pool rows arrive with the old group
  // names, and the rule module validates against the approved tree.
  const mappedRows = [];
  for (const row of byId.values()) {
    const leaf = leafOf(row);
    if (leaf !== row.subcategory) report.leafRemapped = (report.leafRemapped ?? 0) + 1;
    const mapped = mapRow({ ...row, subcategory: leaf });
    if (mapped.how === 'unmapped') { report.skipped.push({ catalogId: row.catalogId, reason: `no tree mapping for sub-category "${mapped.why}"` }); continue; }
    if (mapped.how === 'review') report.reviewed.push({ catalogId: row.catalogId, name: row.name, placed: `${mapped.group}/${mapped.subcategory}`, why: mapped.why });
    mappedRows.push({ ...row, group: mapped.group, subcategory: mapped.subcategory });
  }

  const { rows: admitted, rejected, refiled } = applyCatalogueRules(mappedRows);
  report.rejected = rejected;
  report.refiled = refiled.length;

  const pinned = [];
  for (const row of admitted) {
    const url = row.source ?? '';
    const key = `${(row.supplier ?? '').toLowerCase()}|${(row.name ?? '').toLowerCase()}`;
    if (url && seenUrls.has(url)) { report.skipped.push({ catalogId: row.catalogId, reason: 'source URL already in the catalogue' }); continue; }
    if (seenKeys.has(key)) { report.skipped.push({ catalogId: row.catalogId, reason: 'same supplier and name already in the catalogue' }); continue; }
    const mappedImage = imageOf(row);
    // A row may explicitly declare that the source publishes no usable pack
    // shot (no_image: true); it is then listed without an image instead of
    // being skipped. Every other imageless row is still refused.
    const image = mappedImage ?? (row.no_image === true ? '' : null);
    if (image === null) { report.skipped.push({ catalogId: row.catalogId, reason: 'no committed image' }); continue; }
    const item = {
      rank: nextRank++, catalogId: row.catalogId, group: row.group, subcategory: row.subcategory,
      name: row.name, supplier: row.supplier, image, w: row.w ?? 480, h: row.h ?? 480, source: row.product_url ?? row.source,
      ...(row.availability ? { availability: row.availability } : {}),
      ...(row.note ? { note: row.note } : {}),
    };
    if (row.pin_top === true) pinned.push(item); else items.push(item);
    seenUrls.add(url); seenKeys.add(key);
    report.passed += 1;
    report.imported.push({ catalogId: item.catalogId, to: `${item.group}/${item.subcategory}`, ...(row.pin_top === true ? { pinned: true } : {}) });
  }

  // Pinned rows lead the catalogue. The catalogue page renders items in
  // file order, so placement lives in the data itself: pinned rows are
  // prepended and ranks are reassigned sequentially, preserving the
  // existing relative order of every other row.
  if (pinned.length) {
    const merged = [...pinned, ...items];
    merged.forEach((item, index) => { item.rank = index + 1; });
    items.length = 0;
    items.push(...merged);
  }

  const out = { ...catalogue, count: items.length, items };
  console.log(JSON.stringify({
    pool: report.pool, staged: report.staged, holds: holds.length, passed: report.passed, blocked: report.blocked.length,
    rejected: report.rejected.length, skipped: report.skipped.length, reviewed: report.reviewed.length,
    refiled: report.refiled, catalogue_rows: items.length,
  }, null, 1));

  if (DRY) { console.log('DRY_RUN no files written'); return; }
  fs.writeFileSync(CATALOGUE, JSON.stringify(out, null, 2) + '\n');
  fs.writeFileSync('data/catalog-3k-import-report.json', JSON.stringify(report, null, 1) + '\n');
  console.log('WROTE', CATALOGUE, items.length);
}

main();
