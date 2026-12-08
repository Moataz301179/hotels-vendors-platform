/**
 * Retail consumer pack rule for the public HotelsVendors catalogue.
 *
 * Mozi's rule (stated 2026-12-01): hotel items only, nothing supermarket;
 * retail-packed food is rejected. The 2026-12-09 audit found 15 rows under the
 * sub-category "Snacks & confectionery", which is not in the approved
 * structure: 5 LUCA crisp bags and 5 Domty retail bakery/cheese packs (both
 * named for removal), 1 LOUMI single-jar jam (same rule), and 3 legitimate
 * hotel food rows that were simply mis-filed (Edamame, Siwi Dates, and two
 * Chirripo honey-processed coffees, which the supplier sells as whole beans).
 *
 * This module is the single place the rule lives. The build scripts apply it to
 * staging rows before writing data/catalog-3k.json, so a re-crawl cannot
 * re-admit a rejected row, and prune-retail-packs.mjs applies it to the staging
 * files and to the generated catalogue.
 */

/** Sub-categories the catalogue is allowed to publish, per group (2026-12-09 data). */
export const APPROVED_SUBCATEGORIES = {
  Food: ['frozen', 'chilled', 'ambient', 'fresh'],
  Beverages: ['water', 'soft drinks', 'juices', 'coffee', 'tea', 'mixes'],
  'Kitchen equipment': [
    'Cooking equipment',
    'Beverage equipment',
    'Food preparation',
    'Commercial kitchen',
    'Warewashing & sinks',
    'Refrigeration',
  ],
  Tableware: [
    'Serveware & trays',
    'Cutlery & knives',
    'Plates, bowls & sets',
    'Glassware',
    'Tableware & buffet',
  ],
  'Guest amenities': ['Room amenities', 'General guest amenities', 'Bath & spa'],
  Furniture: [
    'Sofas & seating',
    'Tables & desks',
    'Beds & bedroom',
    'Furniture sets & other',
    'Storage & shelving',
  ],
  'Maintenance & engineering': [
    'Safety and PPE',
    'Adhesives, sealants & epoxies',
    'Construction materials',
    'Paints & coatings',
    'Hand & power tools',
  ],
  'Pool and outdoor': ['Loungers & sunbeds', 'Outdoor seating', 'Outdoor & pool'],
  Linen: [
    'Towels & bath mats',
    'Bed linen',
    'Pillows, duvets & protection',
    'Table linen',
    'Bathrobes',
    'Throws & blankets',
    'Other linen',
  ],
  Housekeeping: [
    'Pest control',
    'Waste bins',
    'Air care',
    'Tissue & paper',
    'Tools & maintenance',
    'Cleaning chemicals',
    'Laundry care',
  ],
  'Packaging and disposables': [
    'Bags & films',
    'Tape & wrap',
    'Cups, plates & containers',
    'General packaging',
    'Gloves & pins',
    'Boxes & cartons',
  ],
};

/** Sub-categories retired from the catalogue; anything carrying one is rejected. */
export const RETIRED_SUBCATEGORIES = new Set(['Snacks & confectionery']);

/** Rows removed by id (staging numeric id). */
export const REJECT_IDS = new Map([
  [255, 'retail single-jar jam: LOUMI Strawberry Jam Single Jar (AlRamih Group)'],
  [257, 'retail crisp pack: LUCA Hot Chili and Lemon Bag (AlRamih Group)'],
  [258, 'retail crisp pack: LUCA Spiced Cheese Bag (AlRamih Group)'],
  [259, 'retail crisp pack: LUCA Sweet Paprika Bag (AlRamih Group)'],
  [260, 'retail crisp pack: LUCA Tomato Ketchup Bag (AlRamih Group)'],
  [261, 'retail crisp pack: LUCA Vinegar and Salt Bag (AlRamih Group)'],
  [459, 'retail bakery pack: Domty Bites Chocolate With Hazelnut'],
  [472, 'retail bakery pack: Domty Chocolate With Hazelnut'],
  [484, 'retail cheese pack: Domty Creamy natural cheese with cream & Honey'],
  [488, 'retail bakery pack: Domty Croissant with Chocolate & Hazelnut'],
  [557, 'retail bakery pack: Domty Sandwich Chocolate & Smoked Turkey'],
]);

/**
 * The same products caught by supplier + name, so a re-crawl that assigns new
 * ids is still rejected. Deliberately exact: the rule removes the products Mozi
 * rejected and nothing else. Wider retail classes (other Domty bakery packs,
 * single-serve items) are reported for review instead of removed.
 */
const REJECT_PRODUCTS = [
  ['AlRamih Group', 'LOUMI Strawberry Jam Single Jar'],
  ['AlRamih Group', 'LUCA Hot Chili and Lemon Bag'],
  ['AlRamih Group', 'LUCA Spiced Cheese Bag'],
  ['AlRamih Group', 'LUCA Sweet Paprika Bag'],
  ['AlRamih Group', 'LUCA Tomato Ketchup Bag'],
  ['AlRamih Group', 'LUCA Vinegar and Salt Bag'],
  ['Arabian Food Industries (Domty)', 'Bites Chocolate With Hazelnut'],
  ['Arabian Food Industries (Domty)', 'Chocolate With Hazelnut'],
  ['Arabian Food Industries (Domty)', 'Creamy natural cheese with cream & Honey'],
  ['Arabian Food Industries (Domty)', 'Croissant with Chocolate & Hazelnut'],
  ['Arabian Food Industries (Domty)', 'Sandwich Chocolate & Smoked Turkey'],
];

const normalize = (value) => String(value ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
const REJECT_KEYS = new Set(REJECT_PRODUCTS.map(([supplier, name]) => `${normalize(supplier)}|${normalize(name)}`));

/**
 * Retail classes that look like consumer packs but are not on Mozi's rejected
 * list. Rows matching these are reported in the build's review list and kept,
 * so a human decides instead of the build quietly changing the catalogue.
 */
const REVIEW_RULES = [
  {
    supplier: /domty|arabian food industries/i,
    name: /\b(bites|croissant|sandwich)\b|chocolate|hazelnut|cream\s*&\s*honey/i,
    reason: 'retail bakery/cheese pack from Domty; confirm hotel bulk pack before publishing',
  },
  {
    supplier: /.*/,
    name: /\bsingle\s+(jar|serve|portion|pack)\b/i,
    reason: 'single-serve retail pack',
  },
];

/** Mis-filed rows re-filed by id. */
export const REFILE_IDS = new Map([
  [1480, { group: 'Food', subcategory: 'frozen', reason: 'frozen edamame, haas.eg frozen range' }],
  [2631, { group: 'Food', subcategory: 'ambient', reason: 'dried Siwi dates, ambient' }],
  [864, { group: 'Beverages', subcategory: 'coffee', reason: 'honey-processed coffee beans (darksolutioncoffee.com)' }],
  [868, { group: 'Beverages', subcategory: 'coffee', reason: 'honey-processed coffee beans (darksolutioncoffee.com)' }],
]);

/** The same products caught by name, so a re-crawl lands in the right sub-category. */
const REFILE_RULES = [
  { name: /\bedamame\b/i, group: 'Food', subcategory: 'frozen', reason: 'frozen edamame' },
  { name: /\b(siwi|medjool)\b.*\bdates?\b/i, group: 'Food', subcategory: 'ambient', reason: 'dried dates, ambient' },
  { name: /^chirripo\b.*\bhoney\b/i, group: 'Beverages', subcategory: 'coffee', reason: 'honey-processed coffee beans' },
];

function numericIdOf(row) {
  if (Number.isInteger(row.id)) return row.id;
  const match = /^hv-c3k-(\d+)$/.exec(String(row.catalogId ?? ''));
  return match ? Number(match[1]) : null;
}

function catalogIdOf(row, id) {
  if (typeof row.catalogId === 'string' && row.catalogId) return row.catalogId;
  return id === null ? '' : 'hv-c3k-' + String(id).padStart(4, '0');
}

/**
 * Applies the rule to one row.
 * Returns { action: 'keep' | 'refile' | 'reject' | 'review', row?, reason? }.
 */
export function classifyRow(row) {
  const id = numericIdOf(row);
  const name = String(row.name ?? '');
  const supplier = String(row.supplier ?? '');

  let reason = id !== null ? REJECT_IDS.get(id) : undefined;
  if (!reason && REJECT_KEYS.has(`${normalize(supplier)}|${normalize(name)}`)) {
    reason = 'retail consumer pack rejected by Mozi 2026-12-01';
  }
  if (reason) return { action: 'reject', reason };

  let group = row.group;
  let subcategory = row.subcategory;
  let refileReason;
  const byId = id !== null ? REFILE_IDS.get(id) : undefined;
  if (byId) {
    group = byId.group ?? group;
    subcategory = byId.subcategory;
    refileReason = byId.reason;
  } else {
    const hit = REFILE_RULES.find((rule) => rule.name.test(name));
    if (hit && (hit.subcategory !== subcategory || (hit.group && hit.group !== group))) {
      group = hit.group ?? group;
      subcategory = hit.subcategory;
      refileReason = hit.reason;
    }
  }

  if (RETIRED_SUBCATEGORIES.has(subcategory)) {
    return {
      action: 'reject',
      reason: `retired sub-category "${subcategory}": re-file this row to an approved sub-category`,
    };
  }
  const allowed = APPROVED_SUBCATEGORIES[group];
  if (!allowed) return { action: 'reject', reason: `group "${group}" is not in the approved structure` };
  if (!allowed.includes(subcategory)) {
    return { action: 'reject', reason: `sub-category "${subcategory}" is not in the approved structure` };
  }
  if (subcategory !== row.subcategory || group !== row.group) {
    return { action: 'refile', row: { ...row, group, subcategory }, reason: refileReason };
  }

  const review = REVIEW_RULES.find((rule) => rule.supplier.test(supplier) && rule.name.test(name));
  if (review) return { action: 'review', row, reason: review.reason };

  return { action: 'keep', row };
}

/** Applies the rule to a list of rows. */
export function applyCatalogueRules(rows) {
  const kept = [];
  const rejected = [];
  const refiled = [];
  const review = [];
  for (const row of rows) {
    const result = classifyRow(row);
    const id = numericIdOf(row);
    const catalogId = catalogIdOf(row, id);
    if (result.action === 'reject') {
      rejected.push({
        catalogId,
        name: row.name ?? '',
        supplier: row.supplier ?? '',
        subcategory: row.subcategory ?? '',
        reason: result.reason,
      });
      continue;
    }
    if (result.action === 'refile') {
      refiled.push({
        catalogId,
        name: row.name ?? '',
        from: row.subcategory ?? '',
        to: result.row.subcategory,
        reason: result.reason,
      });
    }
    if (result.action === 'review') {
      review.push({ catalogId, name: row.name ?? '', supplier: row.supplier ?? '', subcategory: row.subcategory ?? '', reason: result.reason });
    }
    kept.push(result.row);
  }
  return { rows: kept, rejected, refiled, review };
}
