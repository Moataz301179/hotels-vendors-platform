import { getProductImage } from './lib/marketplace/product-images.ts';
import { readFile } from 'fs/promises';

const names = (await readFile('/tmp/catalog_names.txt', 'utf-8')).split('\n').filter(Boolean);
const categories = ['fb','lin','gra','hk','ffe','eng','spa','it','sec','ose'];

let urlCount = 0;
let gradCount = 0;
const unresolved = [];

for (const name of names) {
  let resolved = null;
  for (const cat of categories) {
    const r = getProductImage({name, category: cat});
    if (r.type === 'url') { resolved = r.src; break; }
  }
  if (resolved) { urlCount++; }
  else { gradCount++; unresolved.push(name); }
}

console.log(`URL: ${urlCount} | Gradient: ${gradCount}`);
console.log('\nUnresolved (no verified image found -> must stay gradient):');
unresolved.forEach(n => console.log(`  - ${n}`));

// Check the specific task examples explicitly
const examples = [
  'Kitchen Knife', 'Cooking Tray', 'Chef Knife', 'Guest Tray', 'Chef', 'Guest Amenity', 'Knife', 'Tray', 'Knife Set',
];
console.log('\nTask example resolution:');
for (const n of examples) {
  let resolved = null;
  for (const c of categories) {
    const r = getProductImage({name: n, category: c});
    if (r.type === 'url') { resolved = r.src; break; }
  }
  console.log(`${n}: ${resolved ? 'URL ' + resolved.substring(0,60) : 'GRADIENT (no verified image)'}`);
}
