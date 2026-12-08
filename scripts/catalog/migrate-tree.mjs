import fs from 'node:fs';
const FILE = process.argv[2] ?? 'data/catalog-3k.json';
const DRY = process.argv[3] === 'dry';
const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const refiles = JSON.parse(fs.readFileSync('scripts/catalog/tree-refiles.json', 'utf8')).refiles;
const FROZEN = /frozen|freezer|ice cream|ice-cream|fries|nugget|fish fillet|prawn|shrimp|squid|calamari|frozen chicken|mozzarella stick|spring roll|samosa/i;
const CHILLED = /chilled|fresh|milk|cheese|labneh|yogurt|yoghurt|butter|cream|cold cuts|sausage|ham\b|bacon|smoked salmon/i;
const COFFEE = /coffee|espresso|bean|cappuccino|latte|nescaf|arabica|robusta|chirripo|honey/i;
const TEA = /\btea\b|shai|chamomile|hibiscus|karkade|karkadeh|anise|earl grey|peppermint|mint tea|green tea|black tea/i;
const MIXES = /hot chocolate|cocoa|powder|mix\b|mixes|syrup|concentrate|cordial|squash/i;
const WATER = /water|mineral|sparkling|elano|aquafina|nestle pure|baraka|delta water/i;
const JUICE = /juice|nectar|pulp|smoothie|kdd|fayrouz/i;
const SOFT = /cola|soda|pepsi|coke|fanta|sprite|seven up|7up|tonic|lemonade|carbonat|soft drink|schweppes|mirinda/i;
const overrides = JSON.parse(fs.readFileSync('scripts/catalog/tree-overrides.json', 'utf8'));
const review = [];
const out = [];
for (const item of data.items) {
  const o = overrides[item.catalogId];
  const r = refiles[item.catalogId];
  if (r) { item.group = r.group; item.subcategory = r.subcategory; out.push({ id: item.catalogId, how: 'refile', to: `${r.group}/${r.subcategory}`, target: r.target }); continue; }
  if (o) { item.group = o.group; item.subcategory = o.subcategory; out.push({ id: item.catalogId, how: 'override', to: `${o.group}/${o.subcategory}`, why: o.why }); continue; }
  if (item.group !== 'Food and beverage') continue;
  const s = item.subcategory, name = item.name ?? '';
  let to = null, how = 'category';
  if (s === 'Dry goods & staples' || s === 'Bakery & pastry') to = ['Food', 'ambient'];
  else if (s === 'Fresh produce') to = ['Food', 'fresh'];
  else if (s === 'Dairy & cheese') to = ['Food', 'chilled'];
  else if (s === 'Chilled & frozen' || s === 'Meat, poultry & seafood') {
    if (FROZEN.test(name)) to = ['Food', 'frozen'];
    else if (CHILLED.test(name)) to = ['Food', 'chilled'];
    else { review.push({ id: item.catalogId, name, from: s, proposed: 'Food/chilled', why: 'no state signal' }); to = ['Food', 'chilled']; how = 'review'; }
  } else if (s === 'Tea & coffee') {
    if (MIXES.test(name)) to = ['Beverages', 'mixes'];
    else if (COFFEE.test(name)) to = ['Beverages', 'coffee'];
    else if (TEA.test(name)) to = ['Beverages', 'tea'];
    else { review.push({ id: item.catalogId, name, from: s, proposed: 'Beverages/tea', why: 'no tea or coffee signal' }); to = ['Beverages', 'tea']; how = 'review'; }
  } else if (s === 'Water, juice & soft drinks') {
    if (WATER.test(name)) to = ['Beverages', 'water'];
    else if (JUICE.test(name)) to = ['Beverages', 'juices'];
    else if (MIXES.test(name)) to = ['Beverages', 'mixes'];
    else if (SOFT.test(name)) to = ['Beverages', 'soft drinks'];
    else { review.push({ id: item.catalogId, name, from: s, proposed: 'Beverages/soft drinks', why: 'no drink type signal' }); to = ['Beverages', 'soft drinks']; how = 'review'; }
  } else { review.push({ id: item.catalogId, name, from: s, proposed: 'unchanged', why: 'no mapping' }); continue; }
  item.group = to[0]; item.subcategory = to[1];
  out.push({ id: item.catalogId, how, to: `${to[0]}/${to[1]}` });
}
const tally = {};
for (const i of data.items) { tally[i.group] ??= {}; tally[i.group][i.subcategory] = (tally[i.group][i.subcategory] ?? 0) + 1; }
const how = out.reduce((m, x) => (m[x.how] = (m[x.how] ?? 0) + 1, m), {});
console.log(JSON.stringify({ rows: data.items.length, sections: Object.keys(tally).length, tally, how, review_count: review.length }, null, 1));
console.log('REVIEW');
for (const r of review) console.log(` ${r.id} | ${r.name.slice(0,55)} | ${r.from} | -> ${r.proposed} | ${r.why}`);
if (!DRY) { fs.writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n'); fs.writeFileSync('data/catalog-3k-tree-report.json', JSON.stringify({ tally, how, review, moves: out }, null, 1) + '\n'); console.log('WROTE'); }
