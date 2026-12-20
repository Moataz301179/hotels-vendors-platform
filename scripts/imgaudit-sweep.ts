// Catalog image↔description audit: run the REAL resolver over every catalog name.
// Usage: npx tsx scratch-sweep.mjs  (from repo root)
import * as fs from 'fs';
import * as path from 'path';
import { getProductImage } from '../lib/marketplace/product-images';

const ROOT = process.cwd();
const names: { name: string; source: string; category: string }[] = [];
const seen = new Set<string>();

function pushNames(list: string[], source: string, category = 'FB') {
  for (const n of list) {
    const t = (n || '').trim();
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push({ name: t, source, category });
  }
}

// 1. JSON data files
const jsonFiles = ['data/catalog-3k.json', 'data/catalog-import-results.json', 'data/catalog-preview.json'];
for (const jf of jsonFiles) {
  const p = path.join(ROOT, jf);
  if (!fs.existsSync(p)) continue;
  const j = JSON.parse(fs.readFileSync(p, 'utf8'));
  const arr = Array.isArray(j) ? j : (j.products || j.items || j.rows || j.catalog || []);
  for (const item of arr) {
    const n = item.name || item.title || item.productName || item['Product Name'] || item.product_name;
    if (n) pushNames([String(n)], jf);
  }
}

// 2. Prisma seeds
const seedFiles = ['prisma/seed-products.ts', 'prisma/seed-catalog.ts', 'prisma/seed-coastal.ts'];
for (const sf of seedFiles) {
  const p = path.join(ROOT, sf);
  if (!fs.existsSync(p)) continue;
  const txt = fs.readFileSync(p, 'utf8');
  // name: "...", or name: `...`, and title: "..."
  const re = /\b(?:name|title)\s*:\s*(['"`])([^'"`]+)\1/g;
  let m;
  while ((m = re.exec(txt))) pushNames([m[2]], sf);
}

// 3. rfq_catalog.json (nested)
const rfq = path.join(ROOT, 'prisma/rfq_catalog.json');
if (fs.existsSync(rfq)) {
  const j = JSON.parse(fs.readFileSync(rfq, 'utf8'));
  const walk = (o: any) => {
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (o && typeof o === 'object') {
      const n = o.name || o.title || o.product_name || o['Product Name'];
      if (typeof n === 'string') pushNames([n], 'rfq_catalog');
      Object.values(o).forEach(walk);
    }
  };
  walk(j);
}

// Resolve every name with the REAL resolver
const results = names.map(({ name, source, category }) => {
  const r = getProductImage({ name, category });
  return { name, source, category, type: r.type, url: r.type === 'url' ? (r as any).src : null };
});

const urlCount = results.filter(r => r.type === 'url').length;
const gradCount = results.filter(r => r.type !== 'url').length;
const uniqueUrls = new Set(results.filter(r => r.url).map(r => r.url!));
console.log(`TOTAL names: ${names.length}`);
console.log(`url: ${urlCount} | gradient: ${gradCount} | unique URLs: ${uniqueUrls.size}`);

// Group by URL for eyeballing
const byUrl = new Map<string, string[]>();
for (const r of results) {
  if (!r.url) continue;
  if (!byUrl.has(r.url)) byUrl.set(r.url, []);
  byUrl.get(r.url)!.push(r.name);
}
// Sort groups by size desc
const groups = [...byUrl.entries()].sort((a, b) => b[1].length - a[1].length);
const out: any = { total: names.length, url: urlCount, gradient: gradCount, uniqueUrls: uniqueUrls.size, groups: [] };
for (const [url, list] of groups) {
  out.groups.push({ url, count: list.length, names: list });
  console.log(`\n[${list.length}] ${url}`);
  console.log(`    ${list.slice(0, 6).join(' | ')}${list.length > 6 ? ` | ...+${list.length - 6}` : ''}`);
}
fs.writeFileSync(path.join(ROOT, '.hermes-audit-sweep.json'), JSON.stringify(out, null, 1));
console.log('\nWrote .hermes-audit-sweep.json');
