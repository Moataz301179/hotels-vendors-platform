import fs from 'node:fs';

const FILE = process.argv[2] ?? 'data/catalog-3k.json';
const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));

const FROZEN = /frozen|freezer|ice cream|ice-cream|fries|nugget|fish fillet|frozen chicken|prawn|shrimp|squid|calamari/i;
const COFFEE = /coffee|espresso|bean|cappuccino|latte|nescaf|instant coffee|arabica|robusta/i;
const TEA = /\btea\b|shai|chamomile|hibiscus|karkade|karkadeh|anise|green tea|black tea|earl grey|peppermint|mint tea/i;
const MIXES = /hot chocolate|cocoa|powder|mix\b|mixes|syrup|concentrate|cordial|squash/i;
const WATER = /water|mineral|sparkling/i;
const JUICE = /juice|nectar|pulp|smoothie/i;
const SOFT = /cola|soda|pepsi|coke|fanta|sprite|seven up|7up|tonic|lemonade|carbonat|soft drink|beverage/i;

const report = { generatedAt: new Date().toISOString(), rules: {}, flagged: [], decisions: [] };
const bump = (k) => { report.rules[k] = (report.rules[k] ?? 0) + 1; };
const flag = (item, from, why, to) => report.flagged.push({ id: item.catalogId, name: item.name, from, to, why });

for (const item of data.items) {
  const g = item.group, s = item.subcategory, name = item.name ?? '';
  if (g !== 'Food and beverage') continue;
  let to = null;
  if (s === 'Dry goods & staples' || s === 'Bakery & pastry') to = ['Food', 'ambient'];
  else if (s === 'Fresh produce') to = ['Food', 'fresh'];
  else if (s === 'Dairy & cheese') to = ['Food', 'chilled'];
  else if (s === 'Chilled & frozen') {
    if (FROZEN.test(name)) to = ['Food', 'frozen'];
    else { to = ['Food', 'chilled']; flag(item, s, 'no frozen signal in the name', 'Food/chilled'); }
  } else if (s === 'Meat, poultry & seafood') {
    if (FROZEN.test(name)) to = ['Food', 'frozen'];
    else if (/chilled|fresh/i.test(name)) to = ['Food', 'chilled'];
    else { to = ['Food', 'chilled']; flag(item, s, 'state not stated in the name', 'Food/chilled'); }
  } else if (s === 'Tea & coffee') {
    if (MIXES.test(name)) to = ['Beverages', 'mixes'];
    else if (COFFEE.test(name)) to = ['Beverages', 'coffee'];
    else if (TEA.test(name)) to = ['Beverages', 'tea'];
    else { to = ['Beverages', 'tea']; flag(item, s, 'neither tea nor coffee signal in the name', 'Beverages/tea'); }
  } else if (s === 'Water, juice & soft drinks') {
    if (WATER.test(name)) to = ['Beverages', 'water'];
    else if (JUICE.test(name)) to = ['Beverages', 'juices'];
    else if (MIXES.test(name)) to = ['Beverages', 'mixes'];
    else if (SOFT.test(name)) to = ['Beverages', 'soft drinks'];
    else { to = ['Beverages', 'soft drinks']; flag(item, s, 'no drink type signal in the name', 'Beverages/soft drinks'); }
  } else {
    flag(item, s, 'food sub-category with no mapping', 'left unchanged');
    continue;
  }
  report.decisions.push({ id: item.catalogId, from: `${g} / ${s}`, to: `${to[0]} / ${to[1]}` });
  bump(`${s} -> ${to[0]}/${to[1]}`);
  item.group = to[0];
  item.subcategory = to[1];
}

fs.writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n');
fs.writeFileSync('data/catalog-3k-tree-report.json', JSON.stringify(report, null, 1) + '\n');
const tally = {};
for (const i of data.items) { tally[i.group] ??= {}; tally[i.group][i.subcategory] = (tally[i.group][i.subcategory] ?? 0) + 1; }
console.log(JSON.stringify({ rows: data.items.length, groups: Object.keys(tally).length, tally, rules: report.rules, flagged: report.flagged.length }, null, 1));
