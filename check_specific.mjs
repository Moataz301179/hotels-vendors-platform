import { getProductImage } from './lib/marketplace/product-images.ts';

const targets = [
  {name: 'Kitchen Knife', expected: 'knife'},
  {name: 'Cooking Tray', expected: 'tray'},
  {name: 'Chef Knife', expected: 'knife'},
  {name: 'Guest Tray', expected: 'tray'},
  {name: 'Chef', expected: 'chef'},
  {name: 'Guest Amenity', expected: 'amenity'},
  {name: 'Kitchen Tray', expected: 'tray'},
  {name: 'Knife', expected: 'knife'},
  {name: 'Tray', expected: 'tray'},
  {name: 'Knife Set', expected: 'knife'},
  {name: 'Stainless Steel Cooking Tray', expected: 'tray'},
  {name: 'Professional Kitchen Knife', expected: 'knife'},
  {name: 'Chef Knife Full Handle', expected: 'knife'},
  {name: 'Guest Amenity Tray', expected: 'tray'},
  {name: 'Housekeeping', expected: 'hk'},
  {name: 'Operating Supplies', expected: 'ose'},
];

for (const t of targets) {
  // Try to resolve across all categories
  let resolved = null;
  let cat = null;
  for (const c of ['fb','lin','gra','hk','ffe','eng','spa','it','sec','ose']) {
    const r = getProductImage({name: t.name, category: c});
    if (r.type === 'url') { resolved = r.src; cat = c; break; }
  }
  console.log(`${t.name}: ${resolved ? 'URL ' + resolved.substring(0,70) : 'GRADIENT'}`);
}
