import { getCategoryImage } from './lib/marketplace/product-images.ts';

const cats = ['fb','lin','gra','hk','ffe','eng','spa','it','sec','ose'];

console.log('=== CATEGORY COVERS (pool[0]) ===');
for (const c of cats) {
  const url = getCategoryImage(c);
  console.log(`${c}: ${url}`);
}
