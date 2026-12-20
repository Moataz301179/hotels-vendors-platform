// Targeted resolver assertions for the 2026-12-19 audit fixes.
import { getProductImage } from '../lib/marketplace/product-images';

const CASES: { name: string; expect: 'url' | 'gradient'; contains?: string; notContains?: string }[] = [
  // ── FIX 1: powder detergents must show the POWDER photo, not the liquid bottle
  { name: 'FGO1 - powder (One Shot Detergent ) - 20 kg', expect: 'url', contains: 'Pralni%20pra%C5%A1ek' },
  { name: 'FGO1 Heavy-Duty Main-Wash Detergent Powder - 20 kg', expect: 'url', contains: 'Pralni%20pra%C5%A1ek' },
  { name: 'LAF TECK (Powder) - Laf-tech is a main wash detergent', expect: 'url', contains: 'Pralni%20pra%C5%A1ek' },
  // liquid detergents keep the liquid bottle
  { name: 'LAF TECK (liquid) - Laf-tech is a main wash detergent', expect: 'url', contains: 'Liquid%20detergent' },
  { name: 'eco pro – alp30 - All in one dishwash liquid detergent', expect: 'url', contains: 'Liquid%20detergent' },
  { name: 'Alka-Pon - CIP alkaline liquid detergent', expect: 'url', contains: 'Liquid%20detergent' },
  { name: 'Laundry Detergent 5kg', expect: 'url', contains: 'Liquid%20detergent' },
  // Powder-FREE gloves must NOT show detergent powder
  { name: 'EXCEL Malaysian Nitrile Gloves, Powder-Free, Size M, Black', expect: 'url', notContains: 'Pralni', contains: 'Nitrile%20Glove' },
  { name: 'KOUGER Thai Powder-Free Latex Gloves - Size XL - White', expect: 'url', notContains: 'Pralni', contains: 'Nitrile%20Glove' },
  { name: 'Gloves Excel nitrile black - examination medical and protection superior (free from powder ) - 100 piece - 50 pairs', expect: 'url', notContains: 'Pralni', contains: 'Nitrile%20Glove' },
  // PULY cleaner powder keeps the cleaner photo (not detergent)
  { name: 'PULY CLEANER POWDER 25GM', expect: 'url', notContains: 'Pralni', contains: 'Bottles%20glor' },
  { name: 'Sanitizer OP (Powder) - A hard stain remover', expect: 'url', notContains: 'Pralni', contains: 'photo-1583947215259' },

  // ── FIX 2: Green Apple must show green apples
  { name: 'Green Apple', expect: 'url', contains: 'Green%20apples%2001' },
  // red-apple products keep the red apple photo
  { name: 'Apple', expect: 'url', contains: 'photo-1560806887' },

  // ── FIX 3: shelves must show the wall-shelf photo, not the bookcase scene
  { name: 'Betty shelf wall hanging', expect: 'url', contains: 'Wooden%20shelf%20with%20wooden%20brackets' },
  { name: 'Betty shelf wall closed', expect: 'url', contains: 'Wooden%20shelf%20with%20wooden%20brackets' },
  { name: 'Nordic wooden shelf unit 40 cm – brown', expect: 'url', contains: 'Wooden%20shelf%20with%20wooden%20brackets' },
  { name: 'New Europa Shelf unit open 35 cm', expect: 'url', contains: 'Wooden%20shelf%20with%20wooden%20brackets' },
  // desks with a shelf resolve to the DESK photo (pre-existing, correct: the
  // product is a desk; the shelf guard keeps them off the shelf photo)
  { name: 'Bohem Study desk with shelf', expect: 'url', contains: 'photo-1518455027359' },
  { name: 'Golf desk with shelf beige 127 cm', expect: 'url', contains: 'photo-1518455027359' },
  // regression spot-checks from earlier audits
  { name: 'Kitchen Knife', expect: 'url', contains: "Chef%27s%20knife" },
  { name: 'Guest Amenity Tray', expect: 'url', contains: 'Laylow' },
  { name: 'Hotel Luggage Rack', expect: 'gradient' },
  { name: 'Canned Tomatoes (24x400g)', expect: 'url', contains: 'Dei%20Fratelli' },
  { name: 'Tuna Steak Sashimi Grade', expect: 'url', contains: 'Ahi%20tuna' },
  { name: 'White rice long grain 10 kg - grade 1st', expect: 'url', contains: 'photo-1586201375761' },
  { name: 'Chlorine Granules', expect: 'gradient' },
  { name: 'Dough Sheeter', expect: 'gradient' },
  { name: 'Paper Towel Roll - Commercial', expect: 'url', contains: 'Paper%20towel' },
];

let pass = 0, fail = 0;
for (const c of CASES) {
  const r = getProductImage({ name: c.name, category: 'FB' });
  const src = (r as any).src || '';
  let ok: boolean;
  if (c.expect === 'gradient') ok = r.type === 'gradient';
  else ok = r.type === 'url' && !!c.contains && src.includes(c.contains);
  if (ok && c.notContains && src.includes(c.notContains)) ok = false;
  console.log(`${ok ? 'PASS' : 'FAIL'}  "${c.name}" -> ${r.type}${r.type === 'url' ? ' ' + src.slice(0, 70) : ''}`);
  ok ? pass++ : fail++;
}
console.log(`\n${pass}/${pass + fail} assertions pass`);
if (fail > 0) process.exit(1);
