// Sweep the real resolver over all catalog names; output per-product resolved image grouped by URL.
import { getProductImage } from './lib/marketplace/product-images.ts';
import { readFile, writeFile } from 'fs/promises';

const names = (await readFile('/var/folders/jq/gd9mhx1s0m7_27g6q4yn7rlc0000gp/T/catalog_names.txt', 'utf-8')).split('\n').filter(Boolean);
const cats = ['fb','lin','gra','hk','ffe','eng','spa','it','sec','ose'];

const byUrl = new Map(); // src -> [{name, cat}]
let gradients = 0;
const gradientNames = [];

for (const name of names) {
  let hit = null;
  for (const cat of cats) {
    const r = getProductImage({ name, category: cat });
    if (r.type === 'url') { hit = { src: r.src, cat }; break; }
  }
  if (hit) {
    if (!byUrl.has(hit.src)) byUrl.set(hit.src, []);
    byUrl.get(hit.src).push({ name, cat: hit.cat });
  } else {
    gradients++;
    gradientNames.push(name);
  }
}

let out = `SWEEP ${names.length} names: ${byUrl.size} unique URLs, ${[...byUrl.values()].reduce((a,v)=>a+v.length,0)} url-resolved, ${gradients} gradient\n\n`;
for (const [src, prods] of [...byUrl.entries()].sort((a,b)=>b[1].length-a[1].length)) {
  out += `### ${src}\n`;
  for (const p of prods.slice(0, 60)) out += `  [${p.cat}] ${p.name}\n`;
  if (prods.length > 60) out += `  ... +${prods.length-60} more\n`;
}
await writeFile('/var/folders/jq/gd9mhx1s0m7_27g6q4yn7rlc0000gp/T/sweep_grouped.txt', out);
console.log(`names=${names.length} uniqueUrls=${byUrl.size} urlResolved=${[...byUrl.values()].reduce((a,v)=>a+v.length,0)} gradients=${gradients}`);
