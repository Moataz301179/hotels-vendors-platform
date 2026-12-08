import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { applyCatalogueRules } from './catalog/retail-pack-rule.mjs';

// Ids the violation audit removed. A re-crawl must never re-admit them.
const BLOCKED = new Set(
  JSON.parse(fs.readFileSync(new URL('./catalog/blocked-catalog-ids.json', import.meta.url), 'utf8')).ids ?? [],
);
const blockedId = (r) => 'hv-c3k-' + String(r.id).padStart(4, '0');

const SRC = '/Users/Moatazi/hv-work/stage-catalog/images';
const OUT = path.resolve('public/catalog-approved-3k');
const STAGING = '/Users/Moatazi/hv-work/cat3k_v2.json';
const rows = JSON.parse(fs.readFileSync(STAGING, 'utf8'));
fs.mkdirSync(OUT, { recursive: true });

// Retail consumer packs and unapproved sub-categories never reach the catalogue,
// however often the supplier pages are re-crawled. Mozi's rule, 2026-12-01.
const { rows: rulesAdmitted, rejected, refiled } = applyCatalogueRules(rows);
const blockedRows = rulesAdmitted.filter((r) => BLOCKED.has(blockedId(r)));
const admitted = rulesAdmitted.filter((r) => !BLOCKED.has(blockedId(r)));

const items = [];
const missing = [];
let done = 0;
for (const r of admitted) {
  const catalogId = 'hv-c3k-' + String(r.id).padStart(4, '0');
  const src = path.join(SRC, r.local_file);
  const outName = 'p' + String(r.rank).padStart(4, '0') + '.webp';
  const outPath = path.join(OUT, outName);
  if (!fs.existsSync(src)) { missing.push({ id: r.id, local_file: r.local_file }); continue; }
  let w = 480, h = 480;
  if (!fs.existsSync(outPath)) {
    try {
      const info = await sharp(src).rotate().resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toFile(outPath);
      w = info.width; h = info.height;
    } catch (e) {
      missing.push({ id: r.id, local_file: r.local_file, error: String(e && e.message) });
      continue;
    }
  } else {
    const m = await sharp(outPath).metadata();
    w = m.width; h = m.height;
  }
  items.push({
    rank: r.rank, catalogId, group: r.group, subcategory: r.subcategory,
    name: r.name, supplier: r.supplier, image: '/catalog-approved-3k/' + outName,
    w, h, source: r.source,
  });
  done++;
  if (done % 200 === 0) console.log('progress', done);
}
fs.writeFileSync('data/catalog-3k.json', JSON.stringify({ version: 2, count: items.length, items }, null, 1) + '\n');
fs.writeFileSync('data/catalog-3k-rejects.json', JSON.stringify({
  generatedAt: new Date().toISOString(),
  staging: STAGING,
  staged: rows.length,
  admitted: items.length,
  rejected,
  refiled,
  blocked: blockedRows.length,
  blockedIds: blockedRows.map(blockedId),
}, null, 1) + '\n');
console.log('WROTE', items.length, 'rejected', rejected.length, 'refiled', refiled.length, 'blocked', blockedRows.length, 'missing', missing.length);
fs.writeFileSync('/Users/Moatazi/hv-work/catbuild-missing.json', JSON.stringify(missing, null, 1));
