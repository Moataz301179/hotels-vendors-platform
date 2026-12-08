#!/usr/bin/env node
/**
 * Checks data/catalog-3k.json against the catalogue rules before a release.
 * Exit code 0 means publishable, 1 means something must be fixed.
 *
 * Run: node scripts/catalog/verify-catalog-3k.mjs [path]
 */
import fs from 'node:fs';
import { APPROVED_SUBCATEGORIES, RETIRED_SUBCATEGORIES, classifyRow } from './retail-pack-rule.mjs';

const path = process.argv[2] ?? 'data/catalog-3k.json';
const data = JSON.parse(fs.readFileSync(path, 'utf8'));
const items = data.items ?? [];
const failures = [];

if (data.count !== items.length) failures.push(`count says ${data.count}, items are ${items.length}`);

const seen = new Set();
for (const item of items) {
  const id = item.catalogId ?? '';
  if (!id) failures.push(`row without catalogId: ${item.name}`);
  if (seen.has(id)) failures.push(`duplicate catalogId ${id}`);
  seen.add(id);
  if (RETIRED_SUBCATEGORIES.has(item.subcategory)) failures.push(`${id} uses retired sub-category "${item.subcategory}"`);
  const allowed = APPROVED_SUBCATEGORIES[item.group];
  if (!allowed) failures.push(`${id} group "${item.group}" is not in the approved structure`);
  else if (!allowed.includes(item.subcategory)) failures.push(`${id} sub-category "${item.subcategory}" is not in the approved structure`);
  const verdict = classifyRow(item);
  if (verdict.action === 'reject') failures.push(`${id} matches the retail pack rule: ${verdict.reason}`);
  if (verdict.action === 'refile') failures.push(`${id} is still filed under "${item.subcategory}", should be "${verdict.row.subcategory}"`);
}

const blocked = JSON.parse(fs.readFileSync(new URL('./blocked-catalog-ids.json', import.meta.url), 'utf8'));
const blockedIds = new Set(blocked.ids ?? []);
for (const id of blockedIds) {
  if (seen.has(id)) failures.push(`${id} is on the blocked list but still in the catalogue`);
}

const expected = {
  'hv-c3k-2631': 'ambient',
  'hv-c3k-0864': 'coffee',
  'hv-c3k-0868': 'coffee',
};
for (const [id, subcategory] of Object.entries(expected)) {
  const row = items.find((item) => item.catalogId === id);
  if (!row) failures.push(`${id} is missing from the catalogue`);
  else if (row.subcategory !== subcategory) failures.push(`${id} is in "${row.subcategory}", expected "${subcategory}"`);
}

const tally = new Map();
for (const item of items) tally.set(item.group, (tally.get(item.group) ?? 0) + 1);
console.log(JSON.stringify({
  file: path,
  rows: items.length,
  groups: Object.fromEntries(tally),
  foodSubcategories: [...new Set(items.filter((i) => i.group === 'Food').map((i) => i.subcategory))].sort(),
  beverageSubcategories: [...new Set(items.filter((i) => i.group === 'Beverages').map((i) => i.subcategory))].sort(),
  failures,
}, null, 1));
if (failures.length) process.exit(1);
