export type CatalogItem = {
  rank: number;
  tier: number;
  group: string;
  name: string;
  supplier: string;
  image: string;
  w: number;
  h: number;
  /** Stable public catalogue id, used for the product detail route and the request hand-off. */
  catalogId?: string;
  /** Stable public catalogue id, used for the product detail route and the request hand-off. */
  catalogId?: string;
  /** Stable public catalogue id, used for the product detail route and the request hand-off. */
  catalogId?: string;
  /** Sub-category carried by the catalogue data. When present it wins over the interim keyword mapping. */
  subcategory?: string | null;
};

export type SubNode = { label: string; count: number };
export type GroupNode = { name: string; count: number; subs: SubNode[] };

/** Groups smaller than this are shown without sub-categories. */
const MIN_FOR_SUBS = 8;

/**
 * Interim keyword mapping, used only until the catalogue data carries its own
 * sub-categories. Every product lands in exactly one bucket, so the counts add up.
 */
const FALLBACK_SUBS: Record<string, { label: string; match: RegExp }[]> = {
  'Food and beverage': [
    { label: 'Water, juice & soft drinks', match: /water|nectar|drink|juice|olieny/i },
    { label: 'Tea & coffee', match: /tea|coffee|café|cafe/i },
    { label: 'Bakery & pastry', match: /croissant|pastry|ma'moul|bread|toast|lasagna|um ali/i },
    {
      label: 'Chilled & frozen',
      match: /frozen|chilled|cold cuts|cheese|butter|milk|poultry|meat|labneh|scallop|lobster|cream/i,
    },
    {
      label: 'Fresh produce',
      match: /mango|peach|strawberr|grape|kiwi|pineapple|pomegranate|apple|carrot|spinach|broccoli|molokhia|potato|vegetable|fruit|mushroom/i,
    },
    { label: 'Dry goods & staples', match: /.*/ },
  ],
  Housekeeping: [
    { label: 'Laundry care', match: /laundry|stain remover|softex/i },
    { label: 'Tissue & rolls', match: /tissue|roll/i },
    { label: 'Air care', match: /air freshener/i },
    { label: 'Packing & wrap', match: /film|wrap/i },
    { label: 'Cleaning chemicals', match: /.*/ },
  ],
  Linen: [
    { label: 'Towels & bath mats', match: /towel|bath mat|peshtemal|hammam/i },
    { label: 'Bathrobes', match: /bathrobe/i },
    { label: 'Pillows & mattress protection', match: /pillow|mattress|encasement/i },
    { label: 'Throws & blankets', match: /throw|blanket/i },
    { label: 'Bed linen', match: /.*/ },
  ],
  'Paper and disposables': [
    { label: 'Tissues & kitchen roll', match: /tissue|kitchen towel/i },
    { label: 'Cups, plates & containers', match: /cup|plate|container|box|rizo|sushi/i },
    { label: 'Cutlery & straws', match: /spoon|straw|stirrer|fork/i },
    { label: 'Foil, film & bags', match: /foil|cling|film|wrap|paper|bag|liner/i },
    { label: 'Gloves', match: /glove/i },
    { label: 'Other disposables', match: /.*/ },
  ],
};

function fallbackSub(group: string, name: string): string | null {
  const rules = FALLBACK_SUBS[group];
  if (!rules) return null;
  for (const r of rules) if (r.match.test(name)) return r.label;
  return null;
}

function tally(labels: string[]): SubNode[] {
  const out: SubNode[] = [];
  for (const label of labels) {
    const hit = out.find((s) => s.label === label);
    if (hit) hit.count += 1;
    else out.push({ label, count: 1 });
  }
  return out.sort((a, b) => b.count - a.count);
}

/**
 * Builds the category tree straight from the product data: groups in the order
 * the catalogue lists them, sub-categories from item.subcategory when the data
 * carries it, otherwise from the interim keyword mapping.
 */
export function buildTree(items: CatalogItem[]): GroupNode[] {
  const groups: string[] = [];
  const byGroup = new Map<string, CatalogItem[]>();
  for (const item of items) {
    if (!byGroup.has(item.group)) {
      byGroup.set(item.group, []);
      groups.push(item.group);
    }
    byGroup.get(item.group)!.push(item);
  }
  return groups.map((name) => {
    const list = byGroup.get(name) ?? [];
    let subs: SubNode[] = [];
    if (list.some((i) => !!i.subcategory)) {
      subs = tally(list.map((i) => (i.subcategory ? i.subcategory : 'Other')));
    } else if (list.length >= MIN_FOR_SUBS && FALLBACK_SUBS[name]) {
      subs = tally(list.map((i) => fallbackSub(name, i.name) ?? 'Other'));
    }
    return { name, count: list.length, subs };
  });
}

export function itemsIn(items: CatalogItem[], group: string | null, sub: string | null): CatalogItem[] {
  return items.filter((i) => {
    if (group && i.group !== group) return false;
    if (!sub) return true;
    const label = i.subcategory ? i.subcategory : fallbackSub(i.group, i.name) ?? 'Other';
    return label === sub;
  });
}
