import { getProductImage } from './lib/marketplace/product-images.ts';
import { readFile } from 'fs/promises';

const allNames = new Set();

async function loadSeed(filepath) {
  try {
    const content = await readFile(filepath, 'utf-8');
    const matches = content.match(/name:\s*`([^`]+)`/g) || [];
    matches.forEach(m => {
      const name = m.replace('name:', '').replace(/`/g, '').trim();
      if (name) allNames.add(name);
    });
  } catch(e) {}
}

;(async () => {
  const base = '/Users/Moatazi/hotels-vendors-new';
  const seeds = [
    'prisma/seed-products.ts',
    'prisma/seed-catalog.ts',
    'prisma/seed-extended.ts',
    'prisma/seed-pilot.ts',
    'prisma/seed.ts',
  ];
  for (const s of seeds) await loadSeed(`${base}/${s}`);

  console.log(`Total unique product names: ${allNames.size}`);

  let mismatches = 0;
  let correct = 0;
  let gradients = 0;
  const issues = [];

  for (const name of allNames) {
    const categories = ['fb', 'lin', 'gra', 'hk', 'ffe', 'eng', 'spa', 'it', 'sec', 'ose'];
    let resolved = null;
    for (const cat of categories) {
      const r = getProductImage({name, category: cat});
      if (r.type === 'url') {
        resolved = {name, cat, src: r.src, type: 'url'};
        break;
      }
    }
    if (!resolved) {
      resolved = {name, type: 'gradient'};
      gradients++;
    }

    if (resolved.type === 'url') {
      const srcLower = resolved.src.toLowerCase();
      const nameLower = resolved.name.toLowerCase();

      const collisionChecks = [
        {pattern: /roll.*bread|bread.*roll/, kw: 'roll', issue: 'bread loaves for roll product'},
        {pattern: /smart.*lock|lock.*smart/, kw: 'smart', issue: 'door lock for smart product'},
        {pattern: /panel.*switch|switch.*panel/, kw: 'panel', issue: 'network switch for panel product'},
        {pattern: /sheet.*bed|bed.*sheet/, kw: 'sheet', issue: 'made bed for sheet product'},
        {pattern: /oil.*olive|olive.*oil/, kw: 'oil', issue: 'olive oil for oil product'},
        {pattern: /bath.*skincare|skincare.*bath/, kw: 'bath', issue: 'skincare tubes for bath product'},
        {pattern: /cotton.*fabric|fabric.*cotton/, kw: 'cotton', issue: 'fabric texture for cotton product'},
        {pattern: /shower.*toiletry|toiletry.*shower/, kw: 'shower', issue: 'toiletry bottles for shower product'},
        {pattern: /card.*lock|lock.*card/, kw: 'card', issue: 'hotel key card for card product'},
        {pattern: /led.*workbench|workbench.*led/, kw: 'led', issue: 'engineering workbench for led product'},
        {pattern: /kitchen_roll.*bread|bread.*kitchen_roll/, kw: 'kitchen_roll', issue: 'bread loaves for kitchen roll'},
        {pattern: /container.*glass|glass.*container/, kw: 'container', issue: 'glass containers for container product'},
        {pattern: /towel.*toiletry|toiletry.*towel/, kw: 'towel', issue: 'toiletry bottles for towel product'},
        {pattern: /paint.*roller|roller.*paint/, kw: 'paint', issue: 'paint roller for paint product'},
        {pattern: /spray.*bottle|bottle.*spray/, kw: 'spray', issue: 'spray bottle for spray product'},
        {pattern: /smart.*tv|tv.*smart/, kw: 'smart', issue: 'smart door lock for smart tv'},
        {pattern: /sheet.*paper|paper.*sheet/, kw: 'sheet', issue: 'made bed for paper product'},
        {pattern: /oil.*engine|engine.*oil/, kw: 'oil', issue: 'engine oil for oil product'},
        {pattern: /cotton.*robe|robe.*cotton/, kw: 'cotton', issue: 'flat fabric for robe product'},
        {pattern: /smart.*display|display.*smart/, kw: 'smart', issue: 'Wi-Fi router for smart display'},
        {pattern: /panel.*led|led.*panel/, kw: 'panel', issue: 'LED light panel for panel product'},
        {pattern: /water.*bottle|bottle.*water/, kw: 'water', issue: 'drinking glass for water product'},
        {pattern: /oil.*massage|massage.*oil/, kw: 'oil', issue: 'massage oil for oil product'},
        {pattern: /clean.*card|card.*clean/, kw: 'clean', issue: 'general cleaning for card product'},
        {pattern: /maintenance.*hvac|hvac.*maintenance/, kw: 'maintenance', issue: 'power drill for hvac maintenance'},
        {pattern: /rack.*hubble|hubble.*rack/, kw: 'rack', issue: 'server rack for luggage rack'},
        {pattern: /canned.*tomato|tomato.*canned/, kw: 'tomato', issue: 'fresh tomatoes for canned tomatoes'},
        {pattern: /tea.*iced|iced.*tea/, kw: 'tea', issue: 'iced tea for tea bags'},
        {pattern: /bouillon.*stew|stew.*bouillon/, kw: 'chicken', issue: 'chicken stew for bouillon cubes'},
        {pattern: /salmon.*raw|raw.*salmon/, kw: 'salmon', issue: 'raw salmon for smoked salmon'},
        {pattern: /shrimp.*cooked|cooked.*shrimp/, kw: 'shrimp', issue: 'cooked shrimp for raw shrimp'},
        {pattern: /spice.*packaged|packaged.*spice/, kw: 'spice', issue: 'loose spices for spice mix'},
        {pattern: /detergent.*bleach|bleach.*detergent/, kw: 'detergent', issue: 'bleach bottles for detergent'},
        {pattern: /chair.*plastic|plastic.*chair/, kw: 'chair', issue: 'plastic armchair for wooden chair'},
        {pattern: /towel.*clip|clip.*towel/, kw: 'towel', issue: 'wrong item for towel clip set'},
        {pattern: /frozen.*fish|fish.*frozen/, kw: 'fish', issue: 'cooked salmon for frozen fish'},
        {pattern: /bed.sheet|sheet set/, kw: 'sheet', issue: 'styled bedroom scene for sheet'},
        {pattern: /lobby.sofa|lobby sofa/, kw: '', issue: 'hotel lobby for lobby sofa'},
      ];

      let isWrong = false;
      for (const check of collisionChecks) {
        if (check.pattern.test(nameLower)) {
          console.log(`  >>> WRONG: ${resolved.name} [${resolved.cat}] -> ${check.issue}`);
          isWrong = true;
          mismatches++;
          issues.push({name: resolved.name, category: resolved.cat, issue: check.issue, old_src: resolved.src});
          break;
        }
      }
      if (!isWrong) {
        correct++;
      }
    }
  }

  console.log(`\n=== SWEEP RESULTS ===`);
  console.log(`Total unique names: ${allNames.size}`);
  console.log(`Resolved to URL: ${allNames.size - gradients - mismatches}`);
  console.log(`Gradients: ${gradients}`);
  console.log(`Mismatches flagged: ${mismatches}`);
  console.log(`Correctly matched: ${correct}`);
})();
