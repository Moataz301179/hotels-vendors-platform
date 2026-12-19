import { getProductImage } from './lib/marketplace/product-images.ts';
import { readFile } from 'fs/promises';

const names = (await readFile('/tmp/catalog_names.txt', 'utf-8')).split('\n').filter(Boolean);

const categories = ['fb', 'lin', 'gra', 'hk', 'ffe', 'eng', 'spa', 'it', 'sec', 'ose'];

let urlCount = 0;
let gradientCount = 0;
let mismatches = [];
let correct = [];

const wrongPatterns = [
  {name: 'bread-for-roll', pat: /roll/, bad: /bread/},
  {name: 'smart-lock-for-smart', pat: /smart/, bad: /smart door lock/},
  {name: 'network-switch-for-panel', pat: /panel/, bad: /network switch/},
  {name: 'bed-for-sheet', pat: /sheet/, bad: /made bed/},
  {name: 'olive-oil-for-oil', pat: /\boil\b/, bad: /olive oil/},
  {name: 'skincare-for-bath', pat: /\bbath\b/, bad: /skincare/},
  {name: 'fabric-for-cotton', pat: /\bcotton\b/, bad: /fabric/},
  {name: 'toiletry-for-shower', pat: /\bshower\b/, bad: /toiletry/},
  {name: 'keycard-for-card', pat: /\bcard\b/, bad: /key card/},
  {name: 'workbench-for-led', pat: /\bled\b/, bad: /workbench/},
  {name: 'bread-for-kitchen_roll', pat: /kitchen_roll|kitchen roll/, bad: /bread/},
  {name: 'glass-for-container', pat: /\bcontainer\b/, bad: /glass container/},
  {name: 'toiletry-for-towel', pat: /\btowel\b/, bad: /toiletry/},
  {name: 'roller-for-paint', pat: /\bpaint\b/, bad: /paint roller/},
  {name: 'bottle-for-spray', pat: /\bspray\b/, bad: /spray bottle/},
  {name: 'bed-for-paper-sheet', pat: /sheet/, bad: /bed/},
  {name: 'engine-oil-for-oil', pat: /\boil\b/, bad: /engine oil/},
  {name: 'fabric-for-robe', pat: /\bcotton.*robe|robe.*cotton/, bad: /fabric/},
  {name: 'wifi-for-smart-display', pat: /smart.*display|display.*smart/, bad: /router/},
  {name: 'drinking-glass-for-water', pat: /\bwater.*glass|glass.*water/, bad: /drinking glass/},
  {name: 'massage-oil-for-oil', pat: /\boil.*massage|massage.*oil/, bad: /massage oil/},
  {name: 'cleaning-for-card', pat: /\bclean.*card|card.*clean/, bad: /cleaning/},
  {name: 'drill-for-hvac-maintenance', pat: /maintenance.*hvac|hvac.*maintenance/, bad: /drill/},
  {name: 'server-rack-for-luggage-rack', pat: /luggage.*rack|rack.*luggage/, bad: /server rack/},
  {name: 'fresh-tomato-for-canned-tomato', pat: /canned.*tomato|tomato.*canned/, bad: /fresh tomato/},
  {name: 'iced-tea-for-tea-bag', pat: /tea.*bag|bag.*tea/, bad: /iced tea/},
  {name: 'stew-for-bouillon', pat: /bouillon/, bad: /stew/},
  {name: 'raw-salmon-for-smoked-salmon', pat: /smoked.*salmon|salmon.*smoked/, bad: /raw salmon/},
  {name: 'cooked-shrimp-for-raw-shrimp', pat: /raw.*shrimp|shrimp.*raw/, bad: /cooked shrimp/},
  {name: 'loose-spice-for-mix', pat: /spice.*mix|mix.*spice/, bad: /loose spice/},
  {name: 'bleach-for-detergent', pat: /detergent/, bad: /bleach/},
  {name: 'plastic-chair-for-wooden-chair', pat: /wooden.*chair|chair.*wooden/, bad: /plastic/},
  {name: 'wrong-item-for-towel-clip', pat: /towel.*clip|clip.*towel/, bad: /wrong/},
  {name: 'cooked-salmon-for-frozen-fish', pat: /frozen.*fish|fish.*frozen/, bad: /cooked salmon/},
  {name: 'bedroom-scene-for-sheet', pat: /sheet.*set|bed.*sheet/, bad: /bedroom scene/},
];

for (const name of names) {
  let resolved = null;
  let resolvedCat = null;
  for (const cat of categories) {
    const r = getProductImage({name, category: cat});
    if (r.type === 'url') {
      resolved = r.src;
      resolvedCat = cat;
      break;
    }
  }
  
  if (!resolved) {
    gradientCount++;
    continue;
  }
  
  urlCount++;
  
  // Check against known wrong-subject patterns
  let isWrong = false;
  for (const wp of wrongPatterns) {
    if (wp.pat.test(name.toLowerCase()) && wp.bad.test(resolved.toLowerCase())) {
      mismatches.push({name, category: resolvedCat, issue: wp.name, old_src: resolved});
      isWrong = true;
      break;
    }
  }
  
  if (!isWrong) {
    correct.push({name, category: resolvedCat, src: resolved});
  }
}

console.log(`=== SWEEP RESULTS ===`);
console.log(`Total names: ${names.length}`);
console.log(`URL matches: ${urlCount}`);
console.log(`Gradients: ${gradientCount}`);
console.log(`Wrong-subject: ${mismatches.length}`);
console.log(`Correct: ${correct.length}`);

if (mismatches.length > 0) {
  console.log(`\n=== WRONG-SUBJECT MATCHES ===`);
  mismatches.forEach((m, i) => {
    console.log(`${i+1}. ${m.name} [${m.category}] -> ${m.issue}`);
    console.log(`   Old: ${m.old_src}`);
  });
}

if (correct.length > 0) {
  console.log(`\n=== CORRECT URL MATCHES ===`);
  correct.forEach((m, i) => {
    console.log(`${i+1}. ${m.name} [${m.category}] -> ${m.src.substring(0,80)}`);
  });
}
