/**
 * Maps one catalogue row onto the approved tree.
 * Food is split by state, Beverages is its own section, the other nine
 * sections are left exactly as they are.
 * Returns { group, subcategory, how, why } where how is
 * 'category' (the sub-category decided), 'refile' (manifest target),
 * 'override' (a named product decision) or 'review' (placed, but the row
 * itself gave no signal and the caller must report it).
 */
import fs from 'node:fs';

const here = new URL('.', import.meta.url);
const read = (name, fallback) => {
  try { return JSON.parse(fs.readFileSync(new URL(name, here), 'utf8')); } catch { return fallback; }
};
const REFILES = read('./tree-refiles.json', { refiles: {} }).refiles ?? {};
const OVERRIDES = read('./tree-overrides.json', {});

const FROZEN = /frozen|freezer|ice cream|ice-cream|fries|nugget|fish fillet|prawn|shrimp|squid|calamari|frozen chicken|mozzarella stick|spring roll|samosa/i;
const CHILLED = /chilled|fresh|milk|cheese|labneh|yogurt|yoghurt|butter|cream|cold cuts|sausage|ham\b|bacon|smoked salmon/i;
const COFFEE = /coffee|espresso|bean|cappuccino|latte|nescaf|arabica|robusta|chirripo|honey/i;
const TEA = /\btea\b|shai|chamomile|hibiscus|karkade|karkadeh|anise|earl grey|peppermint|mint tea|green tea|black tea/i;
const MIXES = /hot chocolate|cocoa|powder|mix\b|mixes|syrup|concentrate|cordial|squash/i;
const WATER = /water|mineral|sparkling|elano|aquafina|nestle pure|baraka|delta water/i;
const JUICE = /juice|nectar|pulp|smoothie|kdd|olieny|fayrouz/i;
const SOFT = /cola|soda|pepsi|coke|fanta|sprite|seven up|7up|tonic|lemonade|carbonat|soft drink|schweppes|mirinda/i;

export function mapRow(item) {
  const id = item.catalogId ?? '';
  if (REFILES[id]) return { group: REFILES[id].group, subcategory: REFILES[id].subcategory, how: 'refile', why: REFILES[id].target };
  if (OVERRIDES[id]) return { group: OVERRIDES[id].group, subcategory: OVERRIDES[id].subcategory, how: 'override', why: OVERRIDES[id].why };
  if (item.group !== 'Food and beverage') return { group: item.group, subcategory: item.subcategory, how: 'unchanged', why: '' };
  const s = item.subcategory, name = item.name ?? '';
  if (s === 'Dry goods & staples' || s === 'Bakery & pastry') return { group: 'Food', subcategory: 'ambient', how: 'category', why: s };
  if (s === 'Fresh produce') return { group: 'Food', subcategory: 'fresh', how: 'category', why: s };
  if (s === 'Dairy & cheese') return { group: 'Food', subcategory: 'chilled', how: 'category', why: s };
  if (s === 'Chilled & frozen' || s === 'Meat, poultry & seafood') {
    if (FROZEN.test(name)) return { group: 'Food', subcategory: 'frozen', how: 'category', why: s };
    if (CHILLED.test(name)) return { group: 'Food', subcategory: 'chilled', how: 'category', why: s };
    return { group: 'Food', subcategory: 'chilled', how: 'review', why: 'no state signal in the name' };
  }
  if (s === 'Tea & coffee') {
    if (MIXES.test(name)) return { group: 'Beverages', subcategory: 'mixes', how: 'category', why: s };
    if (COFFEE.test(name)) return { group: 'Beverages', subcategory: 'coffee', how: 'category', why: s };
    if (TEA.test(name)) return { group: 'Beverages', subcategory: 'tea', how: 'category', why: s };
    return { group: 'Beverages', subcategory: 'tea', how: 'review', why: 'no tea or coffee signal in the name' };
  }
  if (s === 'Water, juice & soft drinks') {
    if (WATER.test(name)) return { group: 'Beverages', subcategory: 'water', how: 'category', why: s };
    if (JUICE.test(name)) return { group: 'Beverages', subcategory: 'juices', how: 'category', why: s };
    if (MIXES.test(name)) return { group: 'Beverages', subcategory: 'mixes', how: 'category', why: s };
    if (SOFT.test(name)) return { group: 'Beverages', subcategory: 'soft drinks', how: 'category', why: s };
    return { group: 'Beverages', subcategory: 'soft drinks', how: 'review', why: 'no drink type signal in the name' };
  }
  return { group: item.group, subcategory: item.subcategory, how: 'unmapped', why: s };
}
